/* ============================================================
   quiz.js  --  self-assessment quiz for The Web Browser
   Class project IT 3203, Milestone 2.

   This is client-side form processing (Module 5): everything
   happens in the browser, there is no action or method that
   sends the data to a server, so we use type="button" and a
   click event handler instead of a submit button.

   The script uses the same patterns the course teaches:
     - id on every control so it can be read with getElementById
     - name on the radio / checkbox groups so they behave as
       one group
     - querySelectorAll to read a whole group at once
     - the selectedOptions collection for the listbox
     - addEventListener for the buttons
   ============================================================ */

/* The quiz has a fixed 10-minute limit. This is the number of
   seconds the timer counts down from. */
var QUIZ_LIMIT = 10 * 60;        // 600 seconds
var PASS_MARK = 70;              // a score of 70 out of 100 passes
var POINTS = 10;                // 10 questions, 10 points each = 100

/* Where the timer started and how long the user took, in
   milliseconds. These are read with Date, which the course
   covers, so the recorded time is exact even if the display
   is only updated once a second. */
var startTime = 0;
var elapsed = 0;
var timerId = null;             // the handle for the countdown
var submitted = false;          // true once the answers are checked
var timedOut = false;           // true if the 10-minute limit ended the quiz

/* ----------------------------------------------------------------
   The questions. Each entry keeps the control type, the correct
   answer (or the set of correct answers), and a plain-text
   version of the answer to show in the results. The ids here
   match the ids of the controls in quiz.html.
   ---------------------------------------------------------------- */
var questions = [
  { id: "q1", type: "mc",
    answer: "berners-lee",
    answerText: "Sir Tim Berners-Lee (invented the web and the WorldWideWeb browser, 1989)" },

  { id: "q2", type: "mc",
    answer: "dns",
    answerText: "It turns a domain name into the IP address of the server that holds the page" },

  { id: "q3", type: "mc",
    answer: "webkit",
    answerText: "WebKit (used by Apple's Safari)" },

  { id: "q4", type: "mc",
    answer: "v8",
    answerText: "V8 (Google's engine, used by Chrome and Edge)" },

  /* fill in the blank: accept more than one spelling / form */
  { id: "q5", type: "blank",
    accept: ["layout", "reflow"],
    answerText: "layout (also called reflow)" },

  { id: "q6", type: "blank",
    accept: ["dom", "the dom", "document object model", "the document object model"],
    answerText: "the DOM (the Document Object Model)" },

  /* multi-selection: more than one answer is correct */
  { id: "q7", type: "multi",
    correct: ["parse", "layout", "paint", "composite"],
    answerText: "parse, layout, paint and composite" },

  { id: "q8", type: "multi",
    correct: ["wasm", "service", "geo", "push"],
    answerText: "WebAssembly, service workers (PWAs), the geolocation API and push notifications" },

  /* a dropdown (select) for a single answer */
  { id: "q9", type: "select",
    answer: "2008",
    answerText: "2008" },

  /* a listbox (a multi-select select) for another multi-answer
     question, read with the selectedOptions collection */
  { id: "q10", type: "listbox",
    correct: ["c1", "c2", "c4"],
    answerText: "Chrome is the most used browser, Edge now runs on Chromium, and only a few engines are used today" },
];

/* ----------------------------------------------------------------
   The 10-minute countdown.
   It starts the moment the page is loaded. It shows mm:ss and
   turns red in the last 60 seconds. When it hits zero it
   submits the quiz on its own so the time limit is enforced.

   The countdown repeats on a timer, which needs setInterval and
   clearInterval. Those are not in the Module 4 or 5 material,
   but the requirement to limit the quiz to ten minutes needs
   something that runs again every second, and there is no
   taught DOM event that does that. The Date object that times
   the elapsed minutes is from Module 4.
   ---------------------------------------------------------------- */
function startTimer() {
  startTime = Date.now();          // when the quiz began
  elapsed = 0;

  // draw the first frame, then tick every second
  updateTimer();
  timerId = setInterval(updateTimer, 1000);
}

function updateTimer() {
  var now = Date.now();
  elapsed = now - startTime;
  var remaining = QUIZ_LIMIT - Math.floor(elapsed / 1000);

  var timer = document.getElementById("timer");
  timer.textContent = formatTime(remaining);

  // the last minute turns the timer red. This is Module 5a's
  // "change an element's style from JavaScript"
  // (element.style.property = value), so the warning state needs
  // no extra rule in the stylesheet.
  if (remaining <= 60) {
    timer.style.color = "#c0392b";
  } else {
    timer.style.color = "#1f3a5f";
  }

  // time is up: stop the clock and finish the quiz automatically
  if (remaining <= 0) {
    stopTimer();
    if (!submitted) {
      timedOut = true;
      checkAnswers();
    }
  }
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

/* turn a number of seconds into mm:ss, with a leading zero on
   the seconds so 9:05 does not show as 9:5 */
function formatTime(totalSeconds) {
  var m = Math.floor(totalSeconds / 60);
  var s = totalSeconds % 60;
  var ss = String(s);
  if (s < 10) {
    ss = "0" + ss;
  }
  return m + ":" + ss;
}

/* ----------------------------------------------------------------
   Reading the answers. A separate helper per control type keeps
   the code readable. Each one returns the user's answer.
   ---------------------------------------------------------------- */

/* multiple choice: the single checked radio in the group */
function getMc(id) {
  var checked = document.querySelector('input[name="' + id + '"]:checked');
  return checked ? checked.value : "";
}

/* fill in the blank: normalise the text before comparing so
   "The DOM" and "dom" both count. Only the words matter, so
   extra punctuation and spaces are ignored. */
function normalize(text) {
  return text.trim().toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

function getBlank(id) {
  return normalize(document.getElementById(id).value);
}

/* multi-selection: every checked box in the group. querySelectorAll
   is used because a group can have several checked at once. */
function getMulti(id) {
  var picked = [];
  var boxes = document.querySelectorAll('input[name="' + id + '"]:checked');
  for (var i = 0; i < boxes.length; i++) {
    picked.push(boxes[i].value);
  }
  return picked;
}

/* a dropdown: the value of the chosen option */
function getSelect(id) {
  return document.getElementById(id).value;
}

/* a listbox: the selectedOptions collection holds only the chosen
   rows, which is the pattern the course covers. */
function getListbox(id) {
  var picked = [];
  var opts = document.getElementById(id).selectedOptions;
  for (var i = 0; i < opts.length; i++) {
    picked.push(opts[i].value);
  }
  return picked;
}

/* ----------------------------------------------------------------
   Scoring. Each question is worth 10 points, all or nothing.
   ---------------------------------------------------------------- */

/* two lists are equal if they hold the same values, in any order */
function sameSet(a, b) {
  if (a.length !== b.length) return false;
  var sorted = sortedCopy(a);
  var want = sortedCopy(b);
  for (var i = 0; i < sorted.length; i++) {
    if (sorted[i] !== want[i]) return false;
  }
  return true;
}

/* a sorted copy of an array, so the original list of picked
   answers is left as it was */
function sortedCopy(list) {
  var copy = [];
  for (var i = 0; i < list.length; i++) {
    copy.push(list[i]);
  }
  copy.sort();
  return copy;
}

/* was this one question answered correctly? */
function isCorrect(q) {
  if (q.type === "mc" || q.type === "select") {
    return getAnswer(q.id) === q.answer;
  }
  if (q.type === "blank") {
    var given = getBlank(q.id);
    return q.accept.indexOf(given) !== -1;
  }
  if (q.type === "multi" || q.type === "listbox") {
    return sameSet(getAnswer(q.id), q.correct);
  }
  return false;
}

/* read the answer for a question, no matter its type */
function getAnswer(id) {
  var q = typeOf(id);
  if (q.type === "mc")      return getMc(id);
  if (q.type === "blank")   return getBlank(id);
  if (q.type === "multi")   return getMulti(id);
  if (q.type === "select")  return getSelect(id);
  if (q.type === "listbox") return getListbox(id);
  return "";
}

function typeOf(id) {
  for (var i = 0; i < questions.length; i++) {
    if (questions[i].id === id) return questions[i];
  }
  return null;
}

/* ----------------------------------------------------------------
   Submit / check. Reads every answer, scores it, and shows the
   result at the top of the page.
   ---------------------------------------------------------------- */
function checkAnswers() {
  if (submitted) return;   // only check once
  submitted = true;
  stopTimer();

  // lock the controls so the score cannot change after it is shown
  disableAllInputs();
  document.getElementById("checkBtn").disabled = true;

  // if the clock ran out, say so once at the top
  var note = document.getElementById("timeOutNote");
  note.style.display = timedOut ? "inline" : "none";

  var total = 0;
  var perQuestion = [];

  for (var i = 0; i < questions.length; i++) {
    var q = questions[i];
    var right = isCorrect(q);
    var points = right ? POINTS : 0;
    total += points;
    perQuestion.push({ q: q, right: right, points: points });
  }

  showResults(total, perQuestion);
  // jump to the top so the result is in view
  window.scrollTo(0, 0);
}

/* ----------------------------------------------------------------
   Showing the results.
   ---------------------------------------------------------------- */
function showResults(total, perQuestion) {
  var percent = Math.round((total / (questions.length * POINTS)) * 100);
  var passed = total >= (PASS_MARK / 100 * (questions.length * POINTS));

  var time = timedOut ? formatTime(QUIZ_LIMIT) : formatTime(Math.floor(elapsed / 1000));

  // the top banner: pass or fail, total score, time
  var banner = document.createElement("div");
  banner.className = "result-banner";
  // green for a pass, red for a fail, using color to carry the
  // result (Module 5a: setting an element's style from JS)
  if (passed) {
    banner.style.background = "#1a7d33";
  } else {
    banner.style.background = "#c0392b";
  }

  var passFail = passed ? "Pass" : "Fail";
  banner.innerHTML =
    "<h2>Result: " + passFail + "</h2>" +
    "<div class='stats'>Total score: <strong>" + total + " / 100</strong> (" +
    percent + "%), pass mark " + PASS_MARK + "%. " +
    "Time spent: <strong>" + time + "</strong> of the 10:00 limit." +
    (timedOut ? " <strong>The time limit ran out, so the quiz was submitted on its own.</strong>" : "") +
    "</div>";

  var box = document.getElementById("results");
  box.innerHTML = "";                 // clear any old result
  box.appendChild(banner);

  // a row for every question: its score, whether it was right,
  // and the correct answer
  var intro = document.createElement("h3");
  intro.textContent = "Your answers";
  box.appendChild(intro);

  for (var i = 0; i < perQuestion.length; i++) {
    var p = perQuestion[i];
    var q = p.q;

    var row = document.createElement("div");
    row.className = "res-row " + (p.right ? "correct" : "incorrect");

    var badge = p.right ? "correct" : "incorrect";
    var badgeWord = p.right ? "Correct" : "Incorrect";

    var html =
      "<div class='q-head'>" +
        "<span class='q-number'>Q" + (i + 1) + "</span>" +
        "<span class='res-badge " + badge + "'>" + badgeWord +
        " (" + p.points + " pts)</span>" +
      "</div>" +
      "<div class='q-text'>" + escapeHtml(qTextOf(i)) + "</div>" +
      "<p class='res-answer'>Correct answer: " + escapeHtml(q.answerText) + "</p>";

    // for a blank, show what the user actually typed
    if (q.type === "blank") {
      var given = getBlank(q.id);
      html += "<p class='res-your'>You wrote: " +
        escapeHtml(given === "" ? "(blank)" : given) + "</p>";
    }
    row.innerHTML = html;
    box.appendChild(row);
  }
}

/* pull the visible question text from the page so it matches
   exactly what the user read */
function qTextOf(index) {
  var el = document.getElementById(questions[index].id + "-label");
  if (el) return el.textContent;
  return "";
}

/* turn a text box into plain text for HTML output */
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* ----------------------------------------------------------------
   Reset / retake. Clears every input and the results, then
   starts the timer again. A normal reset button only restores
   the default values, so the results and the timer have to be
   cleared by hand too.
   ---------------------------------------------------------------- */
function resetQuiz() {
  // clear the answers
  var form = document.getElementById("quiz");
  form.reset();

  // clear the results and the time-out note, and put the timer
  // back to its normal colour
  document.getElementById("results").innerHTML = "";
  document.getElementById("timeOutNote").style.display = "none";
  document.getElementById("timer").style.color = "#1f3a5f";

  // re-enable the controls and the check button
  submitted = false;
  timedOut = false;
  enableAllInputs();
  document.getElementById("checkBtn").disabled = false;

  // start the clock again
  startTimer();
}

/* lock / unlock every control in the quiz */
function disableAllInputs() {
  var form = document.getElementById("quiz");
  var controls = form.querySelectorAll("input, select");
  for (var i = 0; i < controls.length; i++) {
    controls[i].disabled = true;
  }
}
function enableAllInputs() {
  var form = document.getElementById("quiz");
  var controls = form.querySelectorAll("input, select");
  for (var i = 0; i < controls.length; i++) {
    controls[i].disabled = false;
  }
}

/* ----------------------------------------------------------------
   Wiring it up. The course recommends addEventListener, so the
   buttons are connected here rather than with onclick in the HTML.
   ---------------------------------------------------------------- */
window.addEventListener("load", function () {
  // start the 10-minute clock as soon as the page is loaded
  startTimer();

  // check answers
  document.getElementById("checkBtn")
    .addEventListener("click", checkAnswers);

  // reset / retake
  document.getElementById("resetBtn")
    .addEventListener("click", resetQuiz);
});
