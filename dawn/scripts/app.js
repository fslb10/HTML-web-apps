import { chapters, concepts, decisions, gardenDays, lenses, questions } from '../data/lesson.js';
import { narrationCues } from '../data/narration-cues.js?voice=neural';
import { celebrate, createSound, makeAtmosphere, makeScenario } from './effects.js';

const $ = (selector, scope = document) => scope.querySelector(selector);
const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const press = (buttons, selected) => buttons.forEach((button) => button.setAttribute('aria-pressed', button === selected));
const mediaPath = (folder, file) => new URL('../assets/' + folder + '/' + file, import.meta.url).href;
const sound = createSound();

const soundToggle = $('#sound');
let soundOn = false;
soundToggle.addEventListener('click', async () => {
  const next = !soundOn;
  soundToggle.disabled = true;
  try {
    await sound.set(next);
    soundOn = next;
    soundToggle.setAttribute('aria-pressed', String(next));
    $('#sound-label').textContent = next ? 'Sound on' : 'Sound off';
  } catch {
    $('#sound-label').textContent = 'Sound unavailable';
  } finally {
    soundToggle.disabled = false;
  }
});

const hero = $('.hero');
const heroVideo = $('#hero-video');
const heroMotion = $('#hero-motion');
const atmosphere = makeAtmosphere($('#embers'));
let heroInView = true;
let pausedMotion = false;
let scrollFrame = 0;
const network = navigator.connection;
const dialogFilm = $('#film-dialog');

function animateHero() {
  const moving = !reduced.matches && !pausedMotion && heroInView && !document.hidden && !dialogFilm.open;
  heroMotion.hidden = reduced.matches;
  heroMotion.setAttribute('aria-label', pausedMotion ? 'Play background motion' : 'Pause background motion');
  heroMotion.firstElementChild.textContent = pausedMotion ? '▶' : 'Ⅱ';
  if (moving) {
    atmosphere.start();
    if (!network?.saveData) {
      if (!heroVideo.hasAttribute('src')) heroVideo.src = heroVideo.dataset.src;
      void heroVideo.play().catch(() => {});
    }
  } else {
    heroVideo.pause();
    atmosphere.stop();
  }
  updateParallax();
}

function updateParallax() {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    const offset = reduced.matches || pausedMotion ? 0 : Math.min(40, Math.max(0, window.scrollY) * .075);
    heroVideo.style.setProperty('--parallax', offset + 'px');
  });
}
heroVideo.addEventListener('playing', () => heroVideo.classList.add('is-playing'));
heroMotion.addEventListener('click', () => {
  pausedMotion = !pausedMotion;
  animateHero();
});
reduced.addEventListener('change', animateHero);
document.addEventListener('visibilitychange', animateHero);
window.addEventListener('scroll', () => { if (heroInView) updateParallax(); }, { passive: true });
new IntersectionObserver(([entry]) => {
  heroInView = entry.isIntersecting;
  animateHero();
}).observe(hero);

const reveal = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (!entry.isIntersecting) return;
  entry.target.classList.add('visible');
  reveal.unobserve(entry.target);
}), { threshold: .08 });
document.body.classList.add('reveal-active');
all('.reveal').forEach((target) => reveal.observe(target));

const routes = all('.route a');
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const link = routes.find((item) => item.hash === '#' + entry.target.id);
    if (entry.isIntersecting) link?.setAttribute('aria-current', 'location');
    else link?.removeAttribute('aria-current');
  });
}, { rootMargin: '-23% 0px -52% 0px' });
routes.forEach((link) => sectionObserver.observe($(link.hash)));

const film = $('#film');
const audio = $('#narration');
function duckSound() {
  sound.duck(!audio.paused || dialogFilm.open);
}
$('#open-film').addEventListener('click', () => {
  audio.pause();
  if (!film.hasAttribute('src')) film.src = film.dataset.src;
  dialogFilm.showModal();
  animateHero();
  duckSound();
  void film.play().catch(() => {});
});
dialogFilm.addEventListener('close', () => {
  film.pause();
  animateHero();
  duckSound();
});

const credits = $('#credits-dialog');
const gif = $('#gif-preview');
$('#open-credits').addEventListener('click', () => {
  gif.src = reduced.matches ? gif.dataset.poster : gif.dataset.src;
  credits.showModal();
});
for (const dialog of [dialogFilm, credits]) {
  $('[data-close]', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const border = dialog.getBoundingClientRect();
    if (event.clientX < border.left || event.clientX > border.right || event.clientY < border.top || event.clientY > border.bottom) dialog.close();
  });
}

const chapterButtons = all('[data-chapter]');
const plates = all('#chapter-plates img');
const chapterCopy = $('#chapter-copy');
const chapterPlates = $('#chapter-plates');
let chapterIndex = 0;
let visiblePlate = 0;
let transitionId = 0;
let pendingSeek = null;
const transcript = $('#transcript-lines');
const seek = $('#narration-seek');
const clock = $('#narration-time');
const playButton = $('#narration-button');
const narrationLabel = $('#narration-label');
const formatTime = (seconds) => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

function syncNarration() {
  const ready = Number.isFinite(audio.duration);
  const seconds = audio.currentTime;
  seek.disabled = !ready;
  seek.value = ready ? Math.round(1000 * seconds / audio.duration) : 0;
  clock.textContent = formatTime(seconds) + (ready ? ' / ' + formatTime(audio.duration) : '');
  const cues = narrationCues[chapters[chapterIndex].audio];
  let active = -1;
  if (ready && !audio.ended) cues.forEach((start, index) => { if (seconds + .07 >= start) active = index; });
  all('.transcript-line', transcript).forEach((line, index) => line.classList.toggle('is-active', index === active));
  chapterPlates.style.setProperty('--narration-scale', 1 + Math.max(0, active) * .033);
}

function loadNarration() {
  const source = mediaPath('audio', chapters[chapterIndex].audio + '.mp3') + '?voice=neural';
  if (audio.src !== source) audio.src = source;
}

function startNarration() {
  loadNarration();
  void audio.play().catch((error) => {
    if (error.name !== 'AbortError') narrationLabel.textContent = 'Retry narration';
  });
}

function setChapter(index, animate = true) {
  const chapter = chapters[index];
  const sequence = ++transitionId;
  chapterIndex = index;
  pendingSeek = null;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  narrationLabel.textContent = 'Play narration';
  press(chapterButtons, chapterButtons[index]);
  $('#chapter-place').textContent = chapter.place;
  $('#chapter-ref').textContent = chapter.reference;
  $('#chapter-title').textContent = chapter.title;
  $('#chapter-summary').textContent = chapter.summary;
  if (animate) {
    const next = 1 - visiblePlate;
    const image = plates[next];
    image.src = mediaPath('images', chapter.image + '.webp');
    void image.decode().then(() => {
      if (transitionId !== sequence) return;
      plates[visiblePlate].classList.add('is-previous');
      plates[visiblePlate].classList.remove('is-current');
      image.classList.remove('is-previous');
      image.classList.add('is-current');
      visiblePlate = next;
    }).catch(() => {});
    chapterCopy.classList.remove('is-changing');
    void chapterCopy.offsetWidth;
    chapterCopy.classList.add('is-changing');
    sound.chime([329.63, 493.88]);
  }
  transcript.replaceChildren(...chapter.lines.map((text, line) => {
    const button = document.createElement('button');
    button.className = 'transcript-line';
    button.type = 'button';
    button.textContent = text;
    button.addEventListener('click', () => {
      loadNarration();
      const start = narrationCues[chapter.audio][line];
      if (Number.isFinite(audio.duration)) audio.currentTime = start;
      else pendingSeek = start;
      startNarration();
    });
    return button;
  }));
  syncNarration();
}

chapterButtons.forEach((button, index) => button.addEventListener('click', () => {
  if (index !== chapterIndex) setChapter(index);
}));
playButton.addEventListener('click', () => {
  if (audio.paused) startNarration();
  else audio.pause();
});
for (const event of ['play', 'pause', 'ended', 'emptied']) {
  audio.addEventListener(event, () => {
    const playing = !audio.paused;
    playButton.firstElementChild.textContent = playing ? 'Ⅱ' : '▶';
    narrationLabel.textContent = playing ? 'Pause narration' : 'Play narration';
    duckSound();
    syncNarration();
  });
}
audio.addEventListener('loadedmetadata', () => {
  if (pendingSeek !== null) {
    audio.currentTime = pendingSeek;
    pendingSeek = null;
  }
  syncNarration();
});
audio.addEventListener('timeupdate', syncNarration);
audio.addEventListener('seeked', syncNarration);
seek.addEventListener('input', () => {
  if (Number.isFinite(audio.duration)) audio.currentTime = audio.duration * Number(seek.value) / 1000;
});
setChapter(0, false);

const viewer = $('#viewer');
const gardenStage = $('#viewer-stage');
const loadGarden = $('#load-garden');
const huntButton = $('#hunt-button');
const huntClues = $('#hunt-clues');
const huntStatus = $('#hunt-status');
const clueButtons = all('[data-clue]');
const dayButtons = all('[data-day]');
let garden;
let day = 'sunday';
let collected = 0;

function updateDay(next) {
  day = next;
  const info = gardenDays[next];
  viewer.dataset.day = next;
  $('#viewer-day').textContent = info.name.toUpperCase();
  $('#viewer-description').textContent = info.description;
  press(dayButtons, dayButtons.find((button) => button.dataset.day === next));
  garden?.setDay(next);
}
dayButtons.forEach((button) => button.addEventListener('click', () => {
  updateDay(button.dataset.day);
  sound.chime([293.66, 440]);
}));

function gardenFallback() {
  garden = undefined;
  $('#viewer-controls').hidden = true;
  $('#viewer-start').hidden = false;
  $('#garden-game').hidden = true;
  $('#viewer-status').textContent = 'ILLUSTRATED GARDEN';
  loadGarden.disabled = false;
  loadGarden.firstChild.textContent = 'Retry interactive 3D ';
  $('#garden-message').textContent = '3D could not start on this device. The day buttons still show each stage of the story.';
}

loadGarden.addEventListener('click', async () => {
  loadGarden.disabled = true;
  $('#garden-message').textContent = 'Loading the 3D garden…';
  try {
    const { createGarden } = await import('./garden.js');
    garden = await createGarden(gardenStage, {
      initialDay: day, reduced,
      onCollect(index) {
        collected++;
        clueButtons[index].disabled = true;
        clueButtons[index].textContent = '✓ ' + clueButtons[index].dataset.name;
        huntStatus.textContent = collected === clueButtons.length
          ? 'All three lights found. The garden is ready for dawn.'
          : collected + ' of ' + clueButtons.length + ' lights found.';
        if (collected === clueButtons.length) huntButton.textContent = 'Play again';
        sound.chime([523.25, 659.25, 783.99]);
      },
      onLoss: gardenFallback
    });
    garden.setDay(day);
    $('#viewer-start').hidden = true;
    $('#viewer-controls').hidden = false;
    $('#garden-game').hidden = false;
    $('#viewer-status').textContent = 'INTERACTIVE 3D';
    gardenStage.tabIndex = 0;
    gardenStage.focus({ preventScroll: true });
  } catch {
    gardenFallback();
  }
});

all('[data-camera]').forEach((button) => button.addEventListener('click', () => garden?.move(button.dataset.camera)));
huntButton.addEventListener('click', () => {
  if (!garden) return;
  collected = 0;
  clueButtons.forEach((button) => {
    button.disabled = false;
    button.textContent = button.dataset.name;
  });
  huntClues.hidden = false;
  huntButton.textContent = 'Restart hunt';
  huntStatus.textContent = '0 of 3 lights found. Select the lights in the garden or use the location buttons.';
  garden.playHunt();
});
clueButtons.forEach((button) => button.addEventListener('click', () => garden?.collect(Number(button.dataset.clue))));

const lensButtons = all('[data-lens]');
const marks = all('.passage mark');
function setLens(button) {
  const content = lenses[button.dataset.lens];
  press(lensButtons, button);
  $('#lens-title').textContent = content.title;
  $('#lens-detail').textContent = content.detail;
  marks.forEach((word) => word.classList.toggle('is-lit', content.words.includes(word.dataset.word)));
}
lensButtons.forEach((button) => button.addEventListener('click', () => setLens(button)));
setLens(lensButtons[0]);

const conceptButtons = all('[data-concept]');
conceptButtons.forEach((button, index) => button.addEventListener('click', () => {
  press(conceptButtons, button);
  $('#concept-text').textContent = concepts[index];
  $('#concept-fill').style.strokeDashoffset = [86, 60, 25, 0][index];
  sound.chime([261.63, 329.63 + index * 64]);
}));

function createChoices(container, items, onSelect) {
  const buttons = items.map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => onSelect(index, buttons));
    return button;
  });
  container.replaceChildren(...buttons);
  return buttons;
}

const animateScenario = makeScenario($('#scenario-canvas'), reduced);
const scenarioButtons = $('#choices');
const scenarioFeedback = $('#scenario-feedback');
const scenarioReset = $('#scenario-reset');
const initialPrompt = $('#scenario-prompt').textContent;
function setScenario(state, focus = true) {
  const node = decisions[state];
  animateScenario(state);
  $('#scenario-prompt').textContent = node.prompt || initialPrompt;
  scenarioFeedback.hidden = !node.feedback;
  scenarioFeedback.textContent = node.feedback || '';
  scenarioReset.hidden = state === 'start';
  if (node.choices) {
    const buttons = createChoices(scenarioButtons, node.choices.map(([label]) => label), (index) => {
      sound.chime();
      setScenario(node.choices[index][1]);
    });
    if (focus) buttons[0].focus({ preventScroll: true });
  } else {
    scenarioButtons.replaceChildren();
    if (focus) scenarioReset.focus({ preventScroll: true });
  }
}
scenarioReset.addEventListener('click', () => setScenario('start'));
setScenario('start', false);

let questionIndex = 0, score = 0, complete = false;
const quizOptions = $('#quiz-options');
const quizNext = $('#quiz-next');
const quizFeedback = $('#quiz-feedback');
const quizQuestion = $('#quiz-question');
const quizProgress = $('#quiz-progress');

function setQuiz(focus = false) {
  const question = questions[questionIndex];
  $('#quiz-count').textContent = (questionIndex + 1) + ' / ' + questions.length;
  quizProgress.value = questionIndex;
  quizQuestion.textContent = question.prompt;
  quizFeedback.hidden = true;
  quizFeedback.textContent = '';
  quizNext.hidden = true;
  const buttons = createChoices(quizOptions, question.options, (index, choices) => {
    const correct = index === question.answer;
    if (correct) {
      score++;
      sound.chime([392, 523.25]);
    }
    choices.forEach((choice, item) => {
      choice.disabled = true;
      if (item === question.answer) choice.classList.add('is-correct');
      if (!correct && item === index) choice.classList.add('is-incorrect');
    });
    quizProgress.value = questionIndex + 1;
    quizFeedback.textContent = (correct ? 'Correct. ' : 'The correct answer is highlighted. ') + question.explanation;
    quizFeedback.hidden = false;
    quizNext.textContent = questionIndex === questions.length - 1 ? 'See results →' : 'Next question →';
    quizNext.hidden = false;
    quizNext.focus({ preventScroll: true });
  });
  if (focus) buttons[0].focus({ preventScroll: true });
}
quizNext.addEventListener('click', () => {
  if (complete) {
    questionIndex = 0;
    score = 0;
    complete = false;
    setQuiz(true);
    return;
  }
  questionIndex++;
  if (questionIndex < questions.length) {
    setQuiz(true);
    return;
  }
  complete = true;
  quizOptions.replaceChildren();
  quizQuestion.textContent = 'You answered ' + score + ' of ' + questions.length + ' correctly.';
  quizFeedback.textContent = 'The journey, garden, and Scripture are available whenever you want to revisit them.';
  quizNext.textContent = 'Try again ↺';
  if (score === questions.length) celebrate($('#quiz-burst'), reduced);
});
setQuiz();
