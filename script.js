// ToDo・カレンダー・繰り返し管理

const STORAGE_KEY = 'class-todo-items-v1';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');

const calendarMonth = document.getElementById('calendar-month');
const calendarDays = document.getElementById('calendar-days');

const prevMonthButton = document.getElementById('prev-month');
const nextMonthButton = document.getElementById('next-month');

const selectedDateText = document.getElementById('selected-date');
const todoCount = document.getElementById('todo-count');
const completedCount = document.getElementById('completed-count');

const repeatMode = document.getElementById('repeat-mode');
const repeatCount = document.getElementById('repeat-count');

const today = new Date();

let selectedDate = getDateKey(today);

let displayedMonth = new Date(
  today.getFullYear(),
  today.getMonth(),
  1
);

let todosByDate = loadTodos();


// 日付を YYYY-MM-DD の形式にする
function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}


// 日付を表示する
function formatDate(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);

  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  });
}


// 日付を指定日数進める
function addDays(dateKey, days) {
  const [year, month, day] = dateKey.split('-').map(Number);

  const date = new Date(year, month - 1, day + days);

  return getDateKey(date);
}


// localStorageからToDoを読み込む
function loadTodos() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '{}'
    );

    // 以前の形式のデータを引き継ぐ
    if (Array.isArray(stored)) {
      return {
        [getDateKey(today)]: stored
      };
    }

    if (stored && typeof stored === 'object') {
      return stored;
    }

    return {};

  } catch {
    return {};
  }
}


// 保存して画面を更新する
function saveAndRender() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(todosByDate)
  );

  renderAll();
}


// 全体を表示する
function renderAll() {
  renderCalendar();
  renderTodos();
}


// カレンダーを表示する
function renderCalendar() {
  calendarDays.replaceChildren();

  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();

  calendarMonth.textContent =
    `${year}年${month + 1}月`;

  // 月の最初の曜日
  const firstDay = new Date(year, month, 1).getDay();

  // 月の日数
  const lastDate = new Date(year, month + 1, 0).getDate();

  // 月初めまで空白を作る
  for (let i = 0; i < firstDay; i++) {
    const blank = document.createElement('div');

    blank.className = 'calendar-empty';

    calendarDays.append(blank);
  }

  // 日付を表示する
  for (let day = 1; day <= lastDate; day++) {

    const date = new Date(year, month, day);
    const dateKey = getDateKey(date);

    const dayTodos = todosByDate[dateKey] || [];

    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'calendar-day';

    // 選択中の日付
    if (dateKey === selectedDate) {
      button.classList.add('selected');
    }

    // 今日の日付
    if (dateKey === getDateKey(today)) {
      button.classList.add('today');
    }

    // 土曜日と日曜日
    if (date.getDay() === 0) {
      button.classList.add('sunday');
    }

    if (date.getDay() === 6) {
      button.classList.add('saturday');
    }

    // 日付の数字
    const number = document.createElement('span');

    number.className = 'calendar-day-number';
    number.textContent = day;

    button.append(number);

    // ToDoがある日に印を付ける
    if (dayTodos.length > 0) {
      const indicator = document.createElement('span');

      indicator.className = 'todo-indicator';

      button.append(indicator);
    }

    button.setAttribute(
      'aria-label',
      `${year}年${month + 1}月${day}日、予定${dayTodos.length}件`
    );

    button.setAttribute(
      'aria-pressed',
      dateKey === selectedDate
    );

    // 日付を押したとき
    button.addEventListener('click', () => {
      selectedDate = dateKey;
      renderAll();
    });

    calendarDays.append(button);
  }
}


// 登録済みToDoを日付ごとにすべて表示する
function renderTodos() {
  list.replaceChildren();

  // 日付順に並べ、予定がある日だけ一覧にする
  const dateKeys = Object.keys(todosByDate)
    .filter(dateKey => Array.isArray(todosByDate[dateKey]) && todosByDate[dateKey].length > 0)
    .sort();

  const allTodos = dateKeys.flatMap(dateKey =>
    todosByDate[dateKey].map(todo => ({ ...todo, dateKey }))
  );

  const completed = allTodos.filter(todo => todo.completed).length;

  selectedDateText.textContent =
    `新しい予定の追加先：${formatDate(selectedDate)}`;

  todoCount.textContent = `${allTodos.length}件の予定`;
  completedCount.textContent = `完了 ${completed}件`;
  emptyMessage.hidden = allTodos.length > 0;

  for (const dateKey of dateKeys) {
    const heading = document.createElement('li');
    heading.className = 'todo-date-heading';
    heading.textContent = formatDate(dateKey);
    list.append(heading);

    for (const todo of todosByDate[dateKey]) {
      const item = document.createElement('li');
      item.className = 'todo-item' + (todo.completed ? ' completed' : '');

      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = Boolean(todo.completed);
      check.setAttribute('aria-label', todo.text + 'を完了にする');
      check.addEventListener('change', () => {
        todo.completed = check.checked;
        saveAndRender();
      });

      const text = document.createElement('span');
      text.className = 'todo-text';
      text.textContent = todo.text;

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'delete-button';
      deleteButton.textContent = '削除';
      deleteButton.setAttribute('aria-label', todo.text + 'を削除');
      deleteButton.addEventListener('click', () => {
        todosByDate[dateKey] = todosByDate[dateKey].filter(item => item.id !== todo.id);
        if (todosByDate[dateKey].length === 0) delete todosByDate[dateKey];
        saveAndRender();
      });

      item.append(check, text, deleteButton);
      list.append(item);
    }
  }
}


// ToDoを追加する
form.addEventListener('submit', event => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) return;

  const mode = repeatMode.value;

  let count = Number(repeatCount.value);

  // 回数の確認
  if (!Number.isInteger(count) || count < 1) {
    alert('繰り返し回数は1以上にしてください。');
    return;
  }

  count = Math.min(count, 365);

  // 繰り返しなしの場合は1件
  if (mode === 'none') {
    count = 1;
  }

  // 同じ繰り返し予定を識別するID
  const seriesId = crypto.randomUUID();

  // 指定回数分の予定を作成
  for (let i = 0; i < count; i++) {

    let offset = 0;

    // 毎日・連続した日
    if (mode === 'daily' || mode === 'consecutive') {
      offset = i;
    }

    // 毎週
    if (mode === 'weekly') {
      offset = i * 7;
    }

    const dateKey = addDays(selectedDate, offset);

    if (!todosByDate[dateKey]) {
      todosByDate[dateKey] = [];
    }

    todosByDate[dateKey].push({
      id: crypto.randomUUID(),
      seriesId: seriesId,
      text: text,
      completed: false
    });
  }

  // 入力欄を空にする
  input.value = '';

  // 設定を初期状態に戻す
  repeatMode.value = 'none';
  repeatCount.value = '1';

  saveAndRender();

  input.focus();
});


// 前の月へ移動
prevMonthButton.addEventListener('click', () => {

  displayedMonth = new Date(
    displayedMonth.getFullYear(),
    displayedMonth.getMonth() - 1,
    1
  );

  selectedDate = getDateKey(displayedMonth);

  renderAll();
});


// 次の月へ移動
nextMonthButton.addEventListener('click', () => {

  displayedMonth = new Date(
    displayedMonth.getFullYear(),
    displayedMonth.getMonth() + 1,
    1
  );

  selectedDate = getDateKey(displayedMonth);

  renderAll();
});


// 最初の画面を表示
renderAll();

// ==============================
// 勉強時間計測・記録機能
// ==============================

const STUDY_STORAGE_KEY = 'todo-study-records-v1';

const timerDisplay = document.getElementById('study-timer');
const startButton = document.getElementById('study-start');
const pauseButton = document.getElementById('study-pause');
const finishButton = document.getElementById('study-finish');

const memoInput = document.getElementById('study-memo');
const studyRecords = document.getElementById('study-records');
const studyTotal = document.getElementById('study-total');
const studyEmpty = document.getElementById('study-empty');

// 言語ごとの表示
const studyTranslations = {
  ja: {
    title: '📚 勉強時間',
    description: '勉強時間を計測して記録しよう！',
    timerLabel: '今回の勉強時間',
    start: 'スタート',
    resume: '再開',
    pause: '一時停止',
    finish: '終了・保存',
    memoLabel: '勉強した内容・メモ',
    memoPlaceholder: '例：数学の二次関数を10問解いた！',
    historyTitle: '📖 勉強記録',
    empty: 'まだ勉強記録がありません。',
    total: '合計',
    hours: '時間',
    minutes: '分',
    seconds: '秒',
    delete: '削除',
    noMemo: 'メモなし',
    confirmFinish: '勉強時間を保存しますか？',
    alertStart: '先にスタートボタンを押してね！'
  },
  en: {
    title: '📚 Study Time',
    description: 'Track and record your study time!',
    timerLabel: 'Current study time',
    start: 'Start',
    resume: 'Resume',
    pause: 'Pause',
    finish: 'Finish & Save',
    memoLabel: 'Study notes',
    memoPlaceholder: 'Example: Solved 10 math problems!',
    historyTitle: '📖 Study History',
    empty: 'No study records yet.',
    total: 'Total',
    hours: 'h ',
    minutes: 'm ',
    seconds: 's',
    delete: 'Delete',
    noMemo: 'No memo',
    confirmFinish: 'Save this study session?',
    alertStart: 'Please start the timer first!'
  },
  ru: {
    title: '📚 Время учёбы',
    description: 'Измеряйте и записывайте время учёбы!',
    timerLabel: 'Текущее время учёбы',
    start: 'Старт',
    resume: 'Продолжить',
    pause: 'Пауза',
    finish: 'Завершить и сохранить',
    memoLabel: 'Заметки об учёбе',
    memoPlaceholder: 'Например: Решено 10 задач по математике!',
    historyTitle: '📖 История учёбы',
    empty: 'Записей пока нет.',
    total: 'Всего',
    hours: ' ч ',
    minutes: ' мин ',
    seconds: ' сек',
    delete: 'Удалить',
    noMemo: 'Без заметки',
    confirmFinish: 'Сохранить эту учебную сессию?',
    alertStart: 'Сначала запустите таймер!'
  },
  eo: {
    title: '📚 Studotempo',
    description: 'Mezuru kaj registru vian studotempon!',
    timerLabel: 'Nuna studotempo',
    start: 'Komenci',
    resume: 'Daŭrigi',
    pause: 'Paŭzi',
    finish: 'Fini kaj konservi',
    memoLabel: 'Studaj notoj',
    memoPlaceholder: 'Ekzemple: Solvis 10 matematikajn problemojn!',
    historyTitle: '📖 Studhistorio',
    empty: 'Ankoraŭ ne estas studregistroj.',
    total: 'Sumo',
    hours: ' h ',
    minutes: ' min ',
    seconds: ' sek',
    delete: 'Forigi',
    noMemo: 'Neniu noto',
    confirmFinish: 'Konservi ĉi tiun studsesion?',
    alertStart: 'Unue komencu la tempmezurilon!'
  }
};

let studyElapsed = 0;
let studyStartedAt = null;
let studyRunning = false;
let studyInterval = null;

let studyData = loadStudyRecords();

function studyText(key) {
  const language = typeof currentLanguage !== 'undefined'
    ? currentLanguage
    : 'ja';

  return (studyTranslations[language] || studyTranslations.ja)[key];
}

// 記録の読み込み
function loadStudyRecords() {
  try {
    const data = JSON.parse(
      localStorage.getItem(STUDY_STORAGE_KEY) || '[]'
    );

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// 時間表示
function formatStudyTime(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0')
  ].join(':');
}

// タイマー更新
function updateStudyTimer() {
  let elapsed = studyElapsed;

  if (studyRunning && studyStartedAt !== null) {
    elapsed += Date.now() - studyStartedAt;
  }

  timerDisplay.textContent = formatStudyTime(elapsed);
}

// ボタン状態更新
function updateStudyButtons() {
  startButton.disabled = studyRunning;
  pauseButton.disabled = !studyRunning;
  finishButton.disabled = studyElapsed === 0 && !studyRunning;

  startButton.textContent = studyElapsed > 0
    ? studyText('resume')
    : studyText('start');
}

// スタート・再開
startButton.addEventListener('click', () => {
  if (studyRunning) return;

  studyStartedAt = Date.now();
  studyRunning = true;

  studyInterval = setInterval(updateStudyTimer, 250);

  updateStudyButtons();
  updateStudyTimer();
});

// 一時停止
pauseButton.addEventListener('click', () => {
  if (!studyRunning) return;

  studyElapsed += Date.now() - studyStartedAt;
  studyStartedAt = null;
  studyRunning = false;

  clearInterval(studyInterval);

  updateStudyTimer();
  updateStudyButtons();
});

// 終了・保存
finishButton.addEventListener('click', () => {
  if (studyRunning) {
    studyElapsed += Date.now() - studyStartedAt;
    studyStartedAt = null;
    studyRunning = false;
    clearInterval(studyInterval);
  }

  if (studyElapsed <= 0) return;

  if (!confirm(studyText('confirmFinish'))) return;

  const memo = memoInput.value.trim();

  studyData.unshift({
    id: crypto.randomUUID(),
    date: getDateKey(new Date()),
    duration: studyElapsed,
    memo: memo
  });

  localStorage.setItem(
    STUDY_STORAGE_KEY,
    JSON.stringify(studyData)
  );

  // タイマーをリセット
  studyElapsed = 0;
  studyStartedAt = null;
  studyRunning = false;

  memoInput.value = '';

  clearInterval(studyInterval);

  updateStudyTimer();
  updateStudyButtons();
  renderStudyRecords();
});

// 記録一覧
function renderStudyRecords() {
  studyRecords.replaceChildren();

  let total = 0;

  studyData.forEach(record => {
    total += record.duration;

    const item = document.createElement('li');
    item.className = 'study-record';

    const date = document.createElement('div');
    date.className = 'study-record-date';
    date.textContent = record.date;

    const time = document.createElement('div');
    time.className = 'study-record-time';
    time.textContent = formatStudyTime(record.duration);

    const memo = document.createElement('div');
    memo.className = 'study-record-memo';
    memo.textContent = record.memo || studyText('noMemo');

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.textContent = studyText('delete');

    deleteButton.addEventListener('click', () => {
      studyData = studyData.filter(
        saved => saved.id !== record.id
      );

      localStorage.setItem(
        STUDY_STORAGE_KEY,
        JSON.stringify(studyData)
      );

      renderStudyRecords();
    });

    item.append(date, time, memo, deleteButton);
    studyRecords.append(item);
  });

  studyEmpty.hidden = studyData.length > 0;

  const hours = Math.floor(total / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);

  studyTotal.textContent =
    `${studyText('total')}：${hours}${studyText('hours')}${minutes}${studyText('minutes')}`;
}

// 勉強機能の翻訳
function applyStudyLanguage() {
  const language = studyTranslations[currentLanguage]
    ? currentLanguage
    : 'ja';

  document.querySelectorAll('[data-study]').forEach(element => {
    const key = element.dataset.study;
    element.textContent = studyTranslations[language][key];
  });

  document.querySelectorAll('[data-study-placeholder]').forEach(element => {
    const key = element.dataset.studyPlaceholder;
    element.placeholder = studyTranslations[language][key];
  });

  updateStudyButtons();
  renderStudyRecords();
}

// 既存の言語切り替えに連動
languageSelect.addEventListener('change', applyStudyLanguage);

// 初期表示
updateStudyTimer();
updateStudyButtons();
applyStudyLanguage();
