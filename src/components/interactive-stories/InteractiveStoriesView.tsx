import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookmarkPlus,
  BookOpen,
  Check,
  Clock3,
  Headphones,
  Pause,
  Play,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CefrLevel, VocabularyWord } from '../../types';
import { audioService } from '../../services/audioService';
import { CefrBadge } from '../common/CefrBadge';

type StoryCategory = 'Vie quotidienne' | 'Voyage' | 'Famille' | 'Culture' | 'Cuisine' | 'Aventures';

interface StorySentence {
  italian: string;
  french: string;
}

interface InteractiveStory {
  id: string;
  title: string;
  titleFr: string;
  level: CefrLevel;
  category: StoryCategory;
  minutes: number;
  objective: string;
  intro: string;
  cover: string;
  sentences: StorySentence[];
  vocabulary: Record<string, string>;
}

const STORIES: InteractiveStory[] = [
  {
    id: 'un-caffe-al-banco',
    title: 'Un caffè al banco',
    titleFr: 'Un café au comptoir',
    level: 'A1',
    category: 'Vie quotidienne',
    minutes: 3,
    objective: 'Commander au café et utiliser les formules de politesse.',
    intro: 'Una piccola pausa nel cuore di Roma.',
    cover: 'from-[#DDA572] via-[#F1D7B5] to-[#F8EDE0]',
    sentences: [
      { italian: 'Ogni mattina, Luca entra in un piccolo bar vicino a casa.', french: 'Chaque matin, Luca entre dans un petit café près de chez lui.' },
      { italian: '«Buongiorno! Un cappuccino e un cornetto, per favore.»', french: '«Bonjour ! Un cappuccino et un croissant, s’il vous plaît.»' },
      { italian: 'Il barista sorride e gli porta la colazione al banco.', french: 'Le serveur sourit et lui apporte le petit-déjeuner au comptoir.' },
      { italian: 'Luca paga, ringrazia e comincia la sua giornata con calma.', french: 'Luca paie, remercie et commence sa journée tranquillement.' },
    ],
    vocabulary: { mattina: 'matin', entra: 'entre', piccolo: 'petit', vicino: 'près', casa: 'maison', buongiorno: 'bonjour', cappuccino: 'cappuccino', cornetto: 'croissant italien', favore: 's’il vous plaît', barista: 'serveur, barista', sorride: 'sourit', colazione: 'petit-déjeuner', banco: 'comptoir', paga: 'paie', ringrazia: 'remercie', giornata: 'journée', calma: 'calme' },
  },
  {
    id: 'il-treno-per-firenze',
    title: 'Il treno per Firenze',
    titleFr: 'Le train pour Florence',
    level: 'A2',
    category: 'Voyage',
    minutes: 5,
    objective: 'Parler des transports, des horaires et demander son chemin.',
    intro: 'Una partenza all’alba, una città tutta da scoprire.',
    cover: 'from-[#829BB2] via-[#CBD8DE] to-[#F1E7D5]',
    sentences: [
      { italian: 'Marta arriva alla stazione con dieci minuti di anticipo.', french: 'Marta arrive à la gare avec dix minutes d’avance.' },
      { italian: 'Controlla il binario sul tabellone e trova il suo posto vicino al finestrino.', french: 'Elle vérifie le quai sur le panneau et trouve sa place près de la fenêtre.' },
      { italian: 'Durante il viaggio, un signore le consiglia una trattoria nel centro di Firenze.', french: 'Pendant le voyage, un monsieur lui conseille une trattoria dans le centre de Florence.' },
      { italian: 'Quando scende dal treno, Marta ha già voglia di esplorare la città.', french: 'Quand elle descend du train, Marta a déjà envie d’explorer la ville.' },
    ],
    vocabulary: { arriva: 'arrive', stazione: 'gare', anticipo: 'avance', binario: 'quai', tabellone: 'panneau d’affichage', posto: 'place', finestrino: 'fenêtre', viaggio: 'voyage', signore: 'monsieur', consiglia: 'conseille', centro: 'centre', scende: 'descend', treno: 'train', voglia: 'envie', esplorare: 'explorer', città: 'ville' },
  },
  {
    id: 'la-domenica-in-famiglia',
    title: 'La domenica in famiglia',
    titleFr: 'Le dimanche en famille',
    level: 'B1',
    category: 'Famille',
    minutes: 6,
    objective: 'Raconter un souvenir et parler des habitudes familiales.',
    intro: 'Profumo di sugo, voci in cucina e una tavola piena.',
    cover: 'from-[#8E9B72] via-[#D4D5B4] to-[#F3E9D1]',
    sentences: [
      { italian: 'La domenica, tutta la famiglia si riunisce a casa della nonna.', french: 'Le dimanche, toute la famille se réunit chez la grand-mère.' },
      { italian: 'Mentre lei prepara il pranzo, i cugini apparecchiano la tavola e raccontano la settimana.', french: 'Pendant qu’elle prépare le déjeuner, les cousins mettent la table et racontent leur semaine.' },
      { italian: 'Nessuno ha fretta: tra una portata e l’altra, le storie si allungano.', french: 'Personne n’est pressé : entre deux plats, les histoires s’allongent.' },
      { italian: 'È in quei momenti semplici che Giulia sente quanto sia fortunata.', french: 'C’est dans ces moments simples que Giulia comprend à quel point elle a de la chance.' },
    ],
    vocabulary: { domenica: 'dimanche', famiglia: 'famille', riunisce: 'réunit', nonna: 'grand-mère', prepara: 'prépare', pranzo: 'déjeuner', cugini: 'cousins', apparecchiano: 'mettent la table', settimana: 'semaine', fretta: 'hâte', portata: 'plat, service', storie: 'histoires', momenti: 'moments', semplici: 'simples', fortunata: 'chanceuse' },
  },
  {
    id: 'un-mercato-di-sapori',
    title: 'Un mercato di sapori',
    titleFr: 'Un marché de saveurs',
    level: 'B2',
    category: 'Cuisine',
    minutes: 7,
    objective: 'Décrire des produits, comparer et exprimer ses préférences.',
    intro: 'Colori, profumi e piccoli segreti della cucina locale.',
    cover: 'from-[#C77E55] via-[#E6BC83] to-[#F4E4C4]',
    sentences: [
      { italian: 'All’alba, il mercato si anima e le bancarelle si riempiono di prodotti locali.', french: 'À l’aube, le marché s’anime et les étals se remplissent de produits locaux.' },
      { italian: 'Elena sceglie pomodori maturi, basilico fresco e un pezzo di pecorino dal sapore intenso.', french: 'Elena choisit des tomates mûres, du basilic frais et un morceau de pecorino au goût prononcé.' },
      { italian: 'Il venditore le spiega che il formaggio viene stagionato nelle colline vicine.', french: 'Le vendeur lui explique que le fromage est affiné dans les collines voisines.' },
      { italian: 'A casa, quegli ingredienti diventeranno un pranzo semplice ma indimenticabile.', french: 'À la maison, ces ingrédients deviendront un déjeuner simple mais inoubliable.' },
    ],
    vocabulary: { alba: 'aube', mercato: 'marché', bancarelle: 'étals', prodotti: 'produits', locali: 'locaux', sceglie: 'choisit', pomodori: 'tomates', maturi: 'mûrs', basilico: 'basilic', fresco: 'frais', pecorino: 'pecorino', sapore: 'goût', venditore: 'vendeur', formaggio: 'fromage', stagionato: 'affiné', colline: 'collines', ingredienti: 'ingrédients', indimenticabile: 'inoubliable' },
  },
  {
    id: 'la-citta-sommersa',
    title: 'La città sommersa',
    titleFr: 'La ville engloutie',
    level: 'C1',
    category: 'Culture',
    minutes: 8,
    objective: 'Lire un récit évocateur et enrichir son vocabulaire descriptif.',
    intro: 'Una leggenda riaffiora dalle acque di una laguna.',
    cover: 'from-[#5A8290] via-[#9EBFC1] to-[#E4DCC7]',
    sentences: [
      { italian: 'Gli abitanti raccontano che, nelle notti senza luna, le campane emergono dalla laguna.', french: 'Les habitants racontent que, les nuits sans lune, les cloches émergent de la lagune.' },
      { italian: 'La leggenda parla di un villaggio che scomparve durante una tempesta improvvisa.', french: 'La légende parle d’un village qui disparut pendant une tempête soudaine.' },
      { italian: 'Eppure, tra i pescatori, c’è chi giura di aver scorto luci tremolanti sotto la superficie.', french: 'Pourtant, parmi les pêcheurs, certains jurent avoir aperçu des lumières vacillantes sous la surface.' },
      { italian: 'Forse la memoria, come l’acqua, custodisce ciò che il tempo non riesce a cancellare.', french: 'Peut-être que la mémoire, comme l’eau, garde ce que le temps ne parvient pas à effacer.' },
    ],
    vocabulary: { abitanti: 'habitants', raccontano: 'racontent', notti: 'nuits', campane: 'cloches', emergono: 'émergent', laguna: 'lagune', leggenda: 'légende', villaggio: 'village', scomparve: 'disparut', tempesta: 'tempête', improvvisa: 'soudaine', pescatori: 'pêcheurs', giura: 'jure', scorto: 'aperçu', tremolanti: 'vacillantes', superficie: 'surface', memoria: 'mémoire', custodisce: 'préserve', cancellare: 'effacer' },
  },
  {
    id: 'oltre-il-sentiero',
    title: 'Oltre il sentiero',
    titleFr: 'Au-delà du sentier',
    level: 'C2',
    category: 'Aventures',
    minutes: 9,
    objective: 'Suivre un récit d’aventure riche en nuances et en expressions.',
    intro: 'Una scelta coraggiosa cambia il corso del viaggio.',
    cover: 'from-[#747C5F] via-[#B8B18A] to-[#E7D9B9]',
    sentences: [
      { italian: 'Senza esitare, Nora abbandonò il sentiero segnalato e seguì il rumore dell’acqua.', french: 'Sans hésiter, Nora quitta le sentier balisé et suivit le bruit de l’eau.' },
      { italian: 'La gola si apriva tra pareti di roccia, dove la luce filtrava a malapena.', french: 'La gorge s’ouvrait entre des parois rocheuses, où la lumière filtrait à peine.' },
      { italian: 'Quella deviazione, che all’inizio sembrava imprudente, la condusse a una valle nascosta.', french: 'Ce détour, qui semblait d’abord imprudent, la mena à une vallée cachée.' },
      { italian: 'Al tramonto, capì che il viaggio non le aveva offerto una meta, ma un nuovo modo di guardare.', french: 'Au coucher du soleil, elle comprit que le voyage ne lui avait pas offert une destination, mais une nouvelle façon de regarder.' },
    ],
    vocabulary: { esitare: 'hésiter', abbandonò: 'quitta', sentiero: 'sentier', segnalato: 'balisé', rumore: 'bruit', gola: 'gorge', pareti: 'parois', filtrava: 'filtrait', malapena: 'à peine', deviazione: 'détour', imprudente: 'imprudent', condusse: 'mena', valle: 'vallée', nascosta: 'cachée', tramonto: 'coucher du soleil', meta: 'destination', guardare: 'regarder' },
  },
];

const LEVELS: Array<'Tous les niveaux' | CefrLevel> = ['Tous les niveaux', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const CATEGORIES: Array<'Toutes les catégories' | StoryCategory> = [
  'Toutes les catégories', 'Vie quotidienne', 'Voyage', 'Famille', 'Culture', 'Cuisine', 'Aventures',
];

const cleanWord = (word: string) => word.replace(/^[^\p{L}]+|[^\p{L}'’-]+$/gu, '');

export const InteractiveStoriesView: React.FC = () => {
  const { vocabulary, addCustomWord } = useApp();
  const [selectedLevel, setSelectedLevel] = useState<'Tous les niveaux' | CefrLevel>('Tous les niveaux');
  const [selectedCategory, setSelectedCategory] = useState<'Toutes les catégories' | StoryCategory>('Toutes les catégories');
  const [activeStoryId, setActiveStoryId] = useState(STORIES[0].id);
  const [activeWord, setActiveWord] = useState<{ key: string; word: string; sentence: StorySentence } | null>(null);
  const [translation, setTranslation] = useState('');
  const [activeWordKey, setActiveWordKey] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [savingWord, setSavingWord] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const playbackSession = useRef(0);
  const lastTouchWord = useRef('');

  const activeStory = STORIES.find(story => story.id === activeStoryId) ?? STORIES[0];
  const filteredStories = STORIES.filter(story =>
    (selectedLevel === 'Tous les niveaux' || story.level === selectedLevel) &&
    (selectedCategory === 'Toutes les catégories' || story.category === selectedCategory)
  );
  const savedWord = activeWord
    ? vocabulary.find(word => word.italian.toLocaleLowerCase('it') === activeWord.word.toLocaleLowerCase('it'))
    : undefined;

  const stopPlayback = () => {
    playbackSession.current += 1;
    audioService.stopSpeaking();
    setIsPlaying(false);
    setIsPaused(false);
  };

  const speakStorySentence = (story: InteractiveStory, sentenceIndex: number, playAll: boolean, session: number) => {
    const sentence = story.sentences[sentenceIndex];
    if (!sentence) return;
    setActiveWord(null);
    setActiveWordKey('');
    setIsPlaying(true);
    setIsPaused(false);
    audioService.speak(sentence.italian, 0.9, () => {
      if (playbackSession.current !== session) return;
      if (playAll && sentenceIndex < story.sentences.length - 1) {
        speakStorySentence(story, sentenceIndex + 1, true, session);
      } else {
        setIsPlaying(false);
      }
    }, charIndex => {
      if (playbackSession.current !== session) return;
      const words = Array.from(sentence.italian.matchAll(/\S+/g));
      const currentIndex = words.findIndex((match, index) => {
        const nextWord = words[index + 1];
        return charIndex >= (match.index ?? 0) && (!nextWord || charIndex < (nextWord.index ?? 0));
      });
      if (currentIndex >= 0) setActiveWordKey(`${story.id}:${sentenceIndex}:${currentIndex}`);
    });
  };

  const playStory = (sentenceIndex = 0, playAll = true) => {
    const session = ++playbackSession.current;
    speakStorySentence(activeStory, sentenceIndex, playAll, session);
  };

  const selectWord = (sentenceIndex: number, wordIndex: number, rawWord: string) => {
    const word = cleanWord(rawWord);
    if (!word) return;
    const key = `${activeStory.id}:${sentenceIndex}:${wordIndex}`;
    if (lastTouchWord.current === key) return;
    lastTouchWord.current = key;
    const sentence = activeStory.sentences[sentenceIndex];
    stopPlayback();
    setActiveWordKey(key);
    setActiveWord({ key, word, sentence });
    const knownTranslation = Object.entries(activeStory.vocabulary).find(([italian]) =>
      italian.toLocaleLowerCase('it') === word.toLocaleLowerCase('it')
    )?.[1] ?? '';
    setTranslation(knownTranslation);
    setSavedNotice(false);
    setIsPlaying(true);
    audioService.speak(word, 0.9, () => setIsPlaying(false));
  };

  const selectWordAtPoint = (x: number, y: number) => {
    const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-story-word]');
    if (!element) return;
    const sentenceIndex = Number(element.dataset.sentenceIndex);
    const wordIndex = Number(element.dataset.wordIndex);
    if (Number.isInteger(sentenceIndex) && Number.isInteger(wordIndex)) {
      selectWord(sentenceIndex, wordIndex, element.dataset.storyWord ?? '');
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' || event.buttons === 0) return;
    selectWordAtPoint(event.clientX, event.clientY);
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (touch) selectWordAtPoint(touch.clientX, touch.clientY);
  };

  const saveWord = async () => {
    if (!activeWord || !translation.trim() || savedWord) return;
    setSavingWord(true);
    const newWord: VocabularyWord = {
      id: `story-${Date.now()}`,
      italian: activeWord.word,
      french: translation.trim(),
      genderOrType: 'expr.',
      level: activeStory.level,
      exampleItalian: activeWord.sentence.italian,
      exampleFrench: activeWord.sentence.french,
      srsBox: 'today',
      reviewCount: 0,
    };
    const saved = await addCustomWord(newWord);
    setSavingWord(false);
    setSavedNotice(saved);
  };

  const changeStory = (storyId: string) => {
    stopPlayback();
    setActiveStoryId(storyId);
    setActiveWord(null);
    setActiveWordKey('');
    lastTouchWord.current = '';
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-12">
      <header className="relative overflow-hidden rounded-[2rem] bg-[#283D35] px-6 py-8 text-white sm:px-10 sm:py-10">
        <div className="absolute -right-10 -top-20 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -right-2 -top-12 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#E8D8B9]">
            <BookOpen size={14} /> LETTURA IMMERSIVA
          </div>
          <h1 className="font-serif text-3xl font-normal tracking-tight sm:text-4xl">Storie Interattive</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
            Segui le parole con il dito: ascolta l’italiano, scopri il significato e aggiungi nuove parole al tuo vocabolario.
          </p>
        </div>
        <div className="relative mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/65">
          <span className="inline-flex items-center gap-1.5"><Volume2 size={14} /> Voce italiana</span>
          <span className="inline-flex items-center gap-1.5"><Headphones size={14} /> Ascolto parola per parola</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 size={14} /> Storie brevi</span>
        </div>
      </header>

      <section className="space-y-4" aria-label="Biblioteca delle storie">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#A08D78]">La biblioteca</p>
            <h2 className="mt-1 font-serif text-2xl font-normal text-[#1F1A17]">Scegli la tua prossima storia</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="story-level">Filtrer par niveau</label>
            <select id="story-level" value={selectedLevel} onChange={event => setSelectedLevel(event.target.value as 'Tous les niveaux' | CefrLevel)}
              className="rounded-xl border border-[#EAE4DA] bg-white px-3 py-2 text-xs font-semibold text-[#4A423D] outline-none focus:border-[#C04A33]">
              {LEVELS.map(level => <option key={level} value={level}>{level === 'Tous les niveaux' ? 'Tous les niveaux' : level}</option>)}
            </select>
            <label className="sr-only" htmlFor="story-category">Filtrer par thème</label>
            <select id="story-category" value={selectedCategory} onChange={event => setSelectedCategory(event.target.value as 'Toutes les catégories' | StoryCategory)}
              className="max-w-[190px] rounded-xl border border-[#EAE4DA] bg-white px-3 py-2 text-xs font-semibold text-[#4A423D] outline-none focus:border-[#C04A33]">
              {CATEGORIES.map(category => <option key={category} value={category}>{category}</option>)}
            </select>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filteredStories.map(story => {
            const isActive = story.id === activeStory.id;
            return (
              <button key={story.id} type="button" onClick={() => changeStory(story.id)}
                aria-pressed={isActive}
                className={`group overflow-hidden rounded-2xl border text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                  isActive ? 'border-[#C04A33] bg-white shadow-sm ring-1 ring-[#C04A33]/15' : 'border-[#EAE4DA] bg-white hover:border-[#D9C5B3]'
                }`}>
                <div className={`relative h-24 overflow-hidden bg-gradient-to-br ${story.cover}`}>
                  <div className="absolute -right-3 -top-8 h-28 w-28 rounded-full border border-white/40" />
                  <div className="absolute right-8 top-7 h-12 w-12 rounded-full bg-white/30 blur-[1px]" />
                  <span className="absolute left-4 top-4 rounded-lg bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#4A423D]">{story.category}</span>
                  {isActive && <span className="absolute bottom-3 right-3 rounded-full bg-[#2A6F55] p-1.5 text-white"><Check size={13} /></span>}
                </div>
                <div className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-lg leading-tight text-[#1F1A17]">{story.title}</h3>
                      <p className="mt-0.5 text-xs text-[#8A817A]">{story.titleFr}</p>
                    </div>
                    <CefrBadge level={story.level} size="sm" />
                  </div>
                  <p className="line-clamp-2 text-xs leading-5 text-[#68605A]">{story.objective}</p>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#93877B]"><Clock3 size={13} /> {story.minutes} min de lecture</div>
                </div>
              </button>
            );
          })}
          {filteredStories.length === 0 && (
            <div className="col-span-full rounded-2xl border border-dashed border-[#D8CFBF] bg-white/60 p-8 text-center text-sm text-[#7A7169]">
              Aucune histoire ne correspond à ces filtres.
            </div>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-[2rem] border border-[#EAE4DA] bg-white shadow-sm">
        <div className={`relative overflow-hidden bg-gradient-to-r ${activeStory.cover} px-6 py-7 sm:px-9 sm:py-8`}>
          <div className="absolute -right-3 -top-20 h-64 w-64 rounded-full border border-white/50" />
          <div className="absolute right-16 -top-12 h-48 w-48 rounded-full border border-white/40" />
          <div className="relative max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <CefrBadge level={activeStory.level} size="sm" />
              <span className="rounded-full bg-white/65 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#62574C]">{activeStory.category}</span>
              <span className="inline-flex items-center gap-1 text-xs text-[#62574C]"><Clock3 size={13} /> {activeStory.minutes} min</span>
            </div>
            <h2 className="mt-3 font-serif text-2xl font-normal text-[#2D2824] sm:text-3xl">{activeStory.title}</h2>
            <p className="mt-1 text-sm text-[#62574C]">{activeStory.intro}</p>
            <p className="mt-3 max-w-xl text-xs leading-5 text-[#62574C]"><span className="font-bold">Obiettivo :</span> {activeStory.objective}</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_290px]">
          <div className="min-w-0 px-5 py-6 sm:px-9 sm:py-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#A08D78]">Ascolta e segui</p>
                <p className="mt-1 text-xs text-[#8A817A]">Tocca una parola o fai scorrere il dito sul testo.</p>
              </div>
              <div className="flex items-center gap-2">
                {!isPlaying ? (
                  <button type="button" onClick={() => playStory()} className="inline-flex items-center gap-2 rounded-xl bg-[#2A6F55] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#225B45]">
                    <Play size={15} fill="currentColor" /> Écouter l’histoire
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={() => {
                      if (isPaused) {
                        window.speechSynthesis.resume();
                        setIsPaused(false);
                      } else {
                        window.speechSynthesis.pause();
                        setIsPaused(true);
                      }
                    }} className="inline-flex items-center gap-2 rounded-xl bg-[#2A6F55] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#225B45]">
                      {isPaused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
                      {isPaused ? 'Reprendre' : 'Pause'}
                    </button>
                    <button type="button" onClick={stopPlayback} aria-label="Arrêter la lecture"
                      className="rounded-xl border border-[#EAE4DA] bg-white p-2.5 text-[#68605A] hover:bg-[#FAF7F2]">
                      <span className="block h-3 w-3 rounded-[2px] bg-current" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div onPointerDown={() => { lastTouchWord.current = ''; }} onPointerMove={handlePointerMove}
              onTouchStart={() => { lastTouchWord.current = ''; }} onTouchMove={handleTouchMove}
              className="space-y-5 touch-pan-y select-none">
              {activeStory.sentences.map((sentence, sentenceIndex) => {
                let wordIndex = 0;
                return (
                  <div key={`${activeStory.id}-${sentenceIndex}`} className="group/sentence relative pr-10">
                    <p className="font-serif-editorial text-[1.25rem] leading-[2.15] text-[#39312C] sm:text-[1.45rem] sm:leading-[2.1]">
                      {sentence.italian.split(/(\s+)/).map((part, partIndex) => {
                        if (/^\s+$/.test(part)) return <React.Fragment key={partIndex}>{part}</React.Fragment>;
                        const currentWordIndex = wordIndex++;
                        const wordKey = `${activeStory.id}:${sentenceIndex}:${currentWordIndex}`;
                        const isHighlighted = activeWordKey === wordKey;
                        return (
                          <span key={partIndex} data-story-word={part} data-sentence-index={sentenceIndex} data-word-index={currentWordIndex}
                            onPointerEnter={event => {
                              if (event.pointerType === 'mouse' && event.buttons > 0) selectWord(sentenceIndex, currentWordIndex, part);
                            }}
                            onClick={() => selectWord(sentenceIndex, currentWordIndex, part)}
                            className={`relative cursor-pointer rounded-md px-0.5 transition-colors duration-200 ${
                              isHighlighted ? 'bg-[#F4D59D] text-[#714B16] shadow-[0_2px_0_#D7A84E]' : 'decoration-[#D9C9B5] decoration-1 underline-offset-4 hover:bg-[#F7F0E7] hover:underline'
                            }`}>
                            {part}
                          </span>
                        );
                      })}
                    </p>
                    <button type="button" onClick={() => playStory(sentenceIndex, false)}
                      title="Écouter cette phrase" aria-label={`Écouter la phrase ${sentenceIndex + 1}`}
                      className="absolute right-0 top-2 rounded-lg p-2 text-[#A0968A] opacity-70 transition-colors hover:bg-[#EDF6F2] hover:text-[#2A6F55] sm:opacity-0 sm:group-hover/sentence:opacity-100">
                      <Volume2 size={17} />
                    </button>
                    <AnimatePresence>
                      {activeStory.sentences[sentenceIndex] && activeWord?.sentence === sentence && (
                        <motion.p initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                          className="mt-1 text-xs leading-5 text-[#93877B]">
                          {sentence.french}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
            <div className="mt-7 flex items-center gap-2 border-t border-[#F0EBE4] pt-4 text-[11px] text-[#93877B]">
              <span className="h-2 w-2 rounded-full bg-[#DDAF60]" />
              Les mots se surlignent au rythme de la voix. Appuie sur un mot pour l’écouter seul.
            </div>
          </div>

          <aside className="border-t border-[#EAE4DA] bg-[#FCFAF7] p-5 sm:p-6 lg:border-l lg:border-t-0">
            <div className="flex items-center gap-2 text-[#2A6F55]">
              <BookOpen size={17} />
              <h3 className="font-serif text-lg text-[#1F1A17]">Mon carnet de mots</h3>
            </div>
            <p className="mt-1 text-xs leading-5 text-[#8A817A]">Sélectionne un mot dans l’histoire pour l’écouter et en noter le sens.</p>
            <AnimatePresence mode="wait">
              {activeWord ? (
                <motion.div key={activeWord.key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                  className="mt-5 rounded-2xl border border-[#EAE4DA] bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-serif text-2xl text-[#2A6F55]">{activeWord.word}</p>
                      <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-[#A0968A]">Dans cette histoire · {activeStory.level}</p>
                    </div>
                    <button type="button" onClick={() => {
                      stopPlayback();
                      setIsPlaying(true);
                      audioService.speak(activeWord.word, 0.9, () => setIsPlaying(false));
                    }} aria-label={`Écouter ${activeWord.word}`}
                      className="rounded-xl bg-[#EDF6F2] p-2.5 text-[#2A6F55] hover:bg-[#DCEFE5]">
                      <Volume2 size={17} />
                    </button>
                  </div>
                  <label htmlFor="story-word-translation" className="mb-1.5 mt-4 block text-[11px] font-semibold text-[#68605A]">Traduction française du mot</label>
                  <input id="story-word-translation" value={translation} onChange={event => setTranslation(event.target.value)}
                    placeholder="Écris ou corrige la traduction" className="w-full rounded-xl border border-[#EAE4DA] bg-[#FCFAF7] px-3 py-2.5 text-sm text-[#39312C] outline-none placeholder:text-[#B5AAA0] focus:border-[#A7C8B6]" />
                  <p className="mt-2 text-[10px] leading-4 text-[#A0968A]">Phrase : {activeWord.sentence.italian}</p>
                  <button type="button" onClick={saveWord} disabled={!translation.trim() || Boolean(savedWord) || savingWord}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2A6F55] px-3 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#225B45] disabled:cursor-not-allowed disabled:bg-[#D9E5DE] disabled:text-[#648271]">
                    {savedWord || savedNotice ? <><Check size={15} /> Enregistré dans mon vocabulaire</> : <><BookmarkPlus size={15} /> {savingWord ? 'Enregistrement…' : 'Ajouter à mon vocabulaire'}</>}
                  </button>
                </motion.div>
              ) : (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="mt-5 rounded-2xl border border-dashed border-[#D8CFBF] bg-white/70 px-4 py-8 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#F1EEE7] text-[#958878]"><BookmarkPlus size={18} /></div>
                  <p className="mt-3 text-xs font-semibold text-[#68605A]">Un mot vous intrigue ?</p>
                  <p className="mt-1 text-[11px] leading-5 text-[#A0968A]">Touchez-le dans le récit pour découvrir sa traduction et l’ajouter à votre liste.</p>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="mt-5 rounded-xl bg-[#F1EEE7] p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#8A817A]">À propos de l’histoire</p>
              <div className="mt-2 flex items-center justify-between text-xs text-[#68605A]">
                <span>Niveau</span><CefrBadge level={activeStory.level} size="sm" />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-[#68605A]">
                <span>Durée estimée</span><span className="font-semibold">{activeStory.minutes} min</span>
              </div>
              <p className="mt-2 text-[11px] leading-5 text-[#7A7169]">{activeStory.objective}</p>
            </div>
          </aside>
        </div>
      </section>

      <p className="text-center text-[11px] text-[#A0968A]">La voix disponible dépend des voix italiennes installées sur votre appareil.</p>
    </div>
  );
};
