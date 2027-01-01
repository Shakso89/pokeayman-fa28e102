import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';

export interface GameDeckItem {
  id: string;
  title: string;
  img: string;
  desc: string;
  fn?: string;
  proOnly?: boolean;
  teacherOnly?: boolean;
}

export const GAMES: GameDeckItem[] = [
  { id: 'dots_boxes', title: 'Dots & Boxes', img: '/pokeayman/assets/games/dots-and-boxes.jpg', desc: 'Answer questions to draw lines and claim boxes.', fn: 'chooseDotsAndBoxes', proOnly: true, teacherOnly: true },
  { id: 'surprise_boxes', title: 'Surprise Boxes', img: '/pokeayman/assets/games/surprise-boxes.jpg', desc: 'Open mystery boxes full of power-ups.', fn: 'chooseBaamboozlePowerUps' },
  { id: 'match_words', title: 'Match Words', img: '/pokeayman/assets/games/match-words.jpg', desc: 'Race to match each word with its picture.', fn: 'chooseMatchWordCount' },
  { id: 'memory_flip', title: 'Memory Flip', img: '/pokeayman/assets/games/memory-flip.jpg', desc: 'Flip the tiles and find the matching pairs.', fn: 'chooseMemoryDifficulty' },
  { id: 'unscramble', title: 'Unscramble', img: '/pokeayman/assets/games/unscramble.jpg', desc: 'Put the mixed-up letters back in order.', fn: 'chooseScrambleWordCount' },
  { id: 'hangman', title: 'Hangman', img: '/pokeayman/assets/games/hangman.jpg', desc: 'Guess the secret word letter by letter.', fn: 'chooseHangmanWordCount' },
  { id: 'crosswords', title: 'Crosswords', img: '/pokeayman/assets/games/crosswords.jpg', desc: 'Solve vocabulary clues and fill the intersecting word grid.', fn: 'chooseCrossword' },
  { id: 'find_me', title: 'Find Me', img: '/pokeayman/assets/games/find-me.jpg', desc: 'Spot the right word as fast as you can.', fn: 'chooseFindMeScore', proOnly: true, teacherOnly: true },
  { id: 'poke_battle', title: 'Poké Battle', img: '/pokeayman/assets/games/poke-battle.jpg', desc: 'Defeat a wild Pokémon and send its reward to your teacher for approval.', fn: 'startVocabBattle', proOnly: true },
];

export interface GameDeckCarouselProps {
  onSelectGame: (id: string) => void;
  games?: GameDeckItem[];
  isProTeacher?: boolean;
}

export const GameDeckCarousel: React.FC<GameDeckCarouselProps> = ({
  onSelectGame,
  games = GAMES,
  isProTeacher = false,
}) => {
  const gamesList = games && games.length ? games : GAMES;
  const [activeIndex, setActiveIndex] = useState(() => Math.floor(gamesList.length / 2));
  const wheelDelta = useRef(0);
  const pointerStart = useRef<{ x: number; index: number; pointerId: number } | null>(null);
  const dragged = useRef(false);

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (!delta) return;
    event.preventDefault();
    wheelDelta.current += delta;
    if (Math.abs(wheelDelta.current) >= 45) {
      const direction = Math.sign(wheelDelta.current);
      setActiveIndex((current) => Math.max(0, Math.min(gamesList.length - 1, current + direction)));
      wheelDelta.current = 0;
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const card = (event.target as HTMLElement).closest<HTMLElement>('[data-deck-index]');
    if (!card || event.button !== 0) return;
    pointerStart.current = {
      x: event.clientX,
      index: Number(card.dataset.deckIndex),
      pointerId: event.pointerId,
    };
    dragged.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const distance = event.clientX - start.x;
    if (Math.abs(distance) < 12 && !dragged.current) return;
    dragged.current = true;
    event.preventDefault();
    setActiveIndex(Math.max(0, Math.min(gamesList.length - 1, start.index + Math.round(-distance / 110))));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStart.current?.pointerId === event.pointerId) {
      pointerStart.current = null;
      window.setTimeout(() => { dragged.current = false; }, 0);
    }
  };

  const handlePrev = () => setActiveIndex((prev) => Math.max(0, prev - 1));
  const handleNext = () => setActiveIndex((prev) => Math.min(gamesList.length - 1, prev + 1));

  const activeGame = gamesList[activeIndex] || gamesList[0];
  const locked = activeGame.teacherOnly && activeGame.proOnly && !isProTeacher;

  return (
    <div className="w-full flex flex-col items-center justify-center py-10 overflow-visible" data-testid="game-deck-carousel">
      {/* Step Header */}
      <div className="text-center mb-12">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Step 1</h2>
        <h1 className="text-3xl font-black text-white tracking-tight">Choose a Game to Play</h1>
        <p className="text-sm text-slate-400 mt-2">Select a game below, then pick the vocabulary lists.</p>
      </div>

      {/* 3D Fanned Deck Container */}
      <div
        className="relative w-full h-[400px] flex items-center justify-center perspective-[1200px] overflow-visible touch-pan-y"
        data-testid="deck-container"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {gamesList.map((game, index) => {
          const offset = index - activeIndex;
          const absOffset = Math.abs(offset);
          const isCenter = offset === 0;

          // Fanning Math (mimicking the homepage arc)
          const translateX = offset * 130; // Spread out horizontally
          const translateY = absOffset * 35; // Push outer cards down to form an arc
          const rotateZ = offset * 10; // Rotate outer cards
          const scale = isCenter ? 1.15 : Math.max(0.85, 1 - absOffset * 0.05); // Center pops out
          const zIndex = 50 - absOffset; // Center is on top
          const opacity = absOffset > 2 ? 0 : (absOffset === 2 ? 0.75 : 1); // Hide cards outside the 5-card viewable arc

          return (
            <div
              key={game.id}
              data-deck-index={index}
              onClick={() => {
                if (dragged.current) {
                  dragged.current = false;
                  return;
                }
                setActiveIndex(index);
              }}
              data-testid={`deck-card-${game.id}`}
              className="absolute top-0 transition-all duration-500 ease-[cubic-bezier(0.25,0.8,0.25,1)] cursor-pointer origin-bottom select-none"
              style={{
                transform: `translateX(${translateX}px) translateY(${translateY}px) scale(${scale}) rotateZ(${rotateZ}deg)`,
                zIndex,
                opacity,
                pointerEvents: absOffset > 2 ? 'none' : 'auto',
              }}
            >
              {/* Option 1: Holographic Gold Secret Rare for Pro Games vs Classic Polaroid for Standard */}
              {game.proOnly ? (
                <div
                  className={`ga-pro-gold-card w-[220px] h-[310px] rounded-xl shadow-2xl flex flex-col p-2.5 transition-all relative overflow-hidden ${
                    isCenter ? 'ga-pro-center shadow-[0_0_35px_rgba(251,191,36,0.5),0_20px_50px_rgba(0,0,0,0.7)]' : 'hover:shadow-xl'
                  }`}
                >
                  <div className="ga-pro-gold-foil absolute inset-0 pointer-events-none rounded-xl" />
                  
                  {/* Upgraded Golden Crown Badge */}
                  <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 font-black text-[9px] tracking-wide px-2 py-0.5 rounded-full shadow-[0_2px_10px_rgba(245,158,11,0.5)] border border-yellow-200/60">
                    <span className="text-[10px] leading-none">👑</span>
                    <span>PRO</span>
                  </div>

                  {/* Top ID Number with Star */}
                  <div className="w-full text-center pb-2 pt-1 text-[11px] font-black text-amber-300/90 tracking-widest flex items-center justify-center gap-1">
                    <span className="text-amber-400 text-[9px]">★</span>
                    <span>#{String(index + 1).padStart(3, '0')}</span>
                  </div>

                  {/* Center Artwork with Metallic Gold Frame */}
                  <div className="w-full flex-1 bg-gradient-to-b from-[#181d2c] to-[#0a0d16] rounded-lg overflow-hidden relative border-2 border-amber-400/50 shadow-[inset_0_0_14px_rgba(251,191,36,0.2)]">
                    <img
                      src={game.img}
                      alt={game.title}
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
                      loading={index === 0 ? 'eager' : 'lazy'}
                    />
                  </div>

                  {/* Bottom Title & Subtitle with Gold Accents */}
                  <div className="w-full text-center pt-4 pb-2 relative z-10">
                    <h3 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-yellow-200 to-amber-300 tracking-tight leading-none truncate px-1 filter drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                      {game.title}
                    </h3>
                    <p className="text-[9px] font-black text-amber-400/90 mt-1.5 tracking-[0.25em] uppercase flex items-center justify-center gap-1">
                      <span>✦</span>
                      <span>POKÉAYMAN PRO</span>
                      <span>✦</span>
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  className={`w-[220px] h-[310px] bg-white rounded-xl shadow-2xl flex flex-col p-2.5 transition-all ${
                    isCenter ? 'ring-4 ring-amber-400 shadow-[0_20px_50px_rgba(0,0,0,0.5)]' : 'hover:shadow-xl'
                  }`}
                >
                  {/* Top ID Number */}
                  <div className="w-full text-center pb-2 pt-1 text-[11px] font-black text-slate-800 tracking-wider">
                    #{String(index + 1).padStart(3, '0')}
                  </div>

                  {/* Center Artwork */}
                  <div className="w-full flex-1 bg-slate-100 rounded-lg overflow-hidden relative border border-slate-200/50">
                    <img
                      src={game.img}
                      alt={game.title}
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
                      loading={index === 0 ? 'eager' : 'lazy'}
                    />
                  </div>

                  {/* Bottom Title & Subtitle */}
                  <div className="w-full text-center pt-4 pb-2">
                    <h3 className="text-xl font-black text-slate-900 tracking-tight leading-none truncate px-1">
                      {game.title}
                    </h3>
                    <p className="text-[9px] font-black text-slate-400 mt-1.5 tracking-[0.2em] uppercase">
                      PokéAyman
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Navigation Controls & Description */}
      <div className="mt-6 max-w-lg w-full flex flex-col items-center">
        <div className="flex items-center gap-6 mb-8 w-full">
          <button
            type="button"
            onClick={handlePrev}
            disabled={activeIndex === 0}
            aria-label="Previous game"
            data-testid="deck-prev-btn"
            className="w-12 h-12 rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-white disabled:opacity-30 hover:bg-slate-700 hover:scale-105 transition active:scale-95 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div className="text-center flex-1">
            <div className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1" data-testid="deck-counter">
              {String(activeIndex + 1).padStart(2, '0')} / {String(gamesList.length).padStart(2, '0')}
            </div>
            <p className="text-base font-medium text-slate-200 min-h-[48px] flex items-center justify-center" data-testid="deck-desc">
              {activeGame.desc}
            </p>
          </div>

          <button
            type="button"
            onClick={handleNext}
            disabled={activeIndex === gamesList.length - 1}
            aria-label="Next game"
            data-testid="deck-next-btn"
            className="w-12 h-12 rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-white disabled:opacity-30 hover:bg-slate-700 hover:scale-105 transition active:scale-95 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        {/* Proceed Button */}
        <button
          type="button"
          disabled={locked}
          onClick={() => onSelectGame(activeGame.id)}
          data-testid="deck-proceed-btn"
          className="px-10 py-3.5 rounded-full bg-amber-400 text-slate-950 font-black text-sm flex items-center gap-2 hover:bg-amber-300 hover:scale-105 active:scale-95 transition-all shadow-[0_0_20px_rgba(251,191,36,0.3)] cursor-pointer"
        >
          <span>{locked ? 'Pro teachers only' : 'Select ' + activeGame.title}</span>
          <Play className="w-4 h-4 fill-current" />
        </button>
      </div>
    </div>
  );
};
