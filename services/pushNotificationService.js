const webPush = require("web-push");

const isConfigured = () =>
  Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);

const configure = () => {
  if (!isConfigured()) return false;
  webPush.setVapidDetails(
    process.env.VAPID_SUBJECT,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
  return true;
};

const sendToSubscriptions = async (subscriptions, payload) => {
  if (!configure()) return { sent: 0, skipped: true };
  const results = await Promise.allSettled(subscriptions.map(async subscription => {
    try {
      await webPush.sendNotification(subscription, JSON.stringify(payload));
      return true;
    } catch (error) {
      if (error.statusCode === 404 || error.statusCode === 410) {
        const PushSubscription = require("../model/PushSubscription");
        await PushSubscription.deleteOne({ endpoint: subscription.endpoint });
        return false;
      }
      throw error;
    }
  }));
  const failed = results.filter(result => result.status === "rejected");
  if (failed.length) {
    console.error(`Échec de ${failed.length} envoi(s) de notification push.`);
  }
  return {
    sent: results.filter(result => result.status === "fulfilled" && result.value).length,
    skipped: false,
  };
};

exports.isConfigured = isConfigured;
exports.getPublicKey = () => process.env.VAPID_PUBLIC_KEY || null;

exports.sendToUser = async (userId, payload) => {
  const PushSubscription = require("../model/PushSubscription");
  const subscriptions = await PushSubscription.find({ userId }).lean();
  return sendToSubscriptions(subscriptions, payload);
};

exports.sendToAllStudents = async payload => {
  const User = require("../model/User");
  const PushSubscription = require("../model/PushSubscription");
  const students = await User.find({ role: "student" }).distinct("_id");
  const subscriptions = await PushSubscription.find({ userId: { $in: students } }).lean();
  return sendToSubscriptions(subscriptions, payload);
};