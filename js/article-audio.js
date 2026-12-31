// "Listen to this article" player for mybone.health.
// - Never starts by itself. The MP3 is not requested until someone presses play.
// - Counts three things in the site's existing Google Analytics, each at most
//   once per page view: audio_play, audio_halfway, audio_complete. The events
//   carry no details of their own; Analytics already knows which page it is on.
(function () {
  'use strict';

  var box = document.querySelector('.mbh-audio');
  if (!box) return;

  // Test sounds are marked data-placeholder and never appear on the real site.
  if (box.hasAttribute('data-placeholder') && /(^|\.)mybone\.health$/i.test(location.hostname)) return;

  var play = box.querySelector('.mbh-audio-play');
  var label = box.querySelector('.mbh-audio-label');
  var back = box.querySelector('.mbh-audio-back');
  var speed = box.querySelector('select');
  var position = box.querySelector('.mbh-audio-position');
  var status = box.querySelector('.mbh-audio-status');
  var audio = null;
  var resumeAt = 0;
  var counted = {};

  function count(name) {
    if (counted[name]) return;
    counted[name] = true;
    if (typeof gtag === 'function') gtag('event', name);
  }

  function clock(seconds) {
    var s = Math.floor(seconds);
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  function show(playing, text) {
    box.classList.toggle('is-playing', playing);
    label.textContent = text;
  }

  function setSpeed() {
    if (!audio) return;
    audio.defaultPlaybackRate = audio.playbackRate = Number(speed.value);
  }

  function failed() {
    if (!audio) return;
    resumeAt = audio.currentTime || resumeAt;
    audio = null;
    show(false, 'Try again');
    status.textContent = "Sorry, the audio didn't load. Check your connection and try again.";
  }

  function create() {
    var a = new Audio();
    a.preload = 'auto';
    a.src = box.getAttribute('data-src');
    a.addEventListener('loadedmetadata', function () {
      if (resumeAt) a.currentTime = resumeAt;
    });
    a.addEventListener('playing', function () {
      status.textContent = '';
      count('audio_play');
    });
    a.addEventListener('waiting', function () {
      status.textContent = 'Loading the audio.';
    });
    // Headphone buttons and phone calls can also pause or resume the audio.
    a.addEventListener('play', function () { show(true, 'Pause'); });
    a.addEventListener('pause', function () {
      if (a === audio && !a.ended) show(false, 'Keep listening');
    });
    a.addEventListener('timeupdate', function () {
      position.textContent = 'Now at ' + clock(a.currentTime) + ' of ';
      if (a.duration && a.currentTime >= a.duration / 2) count('audio_halfway');
    });
    a.addEventListener('ended', function () {
      count('audio_halfway');
      count('audio_complete');
      show(false, 'Listen again');
    });
    a.addEventListener('error', function () { if (a === audio) failed(); });
    return a;
  }

  play.addEventListener('click', function () {
    if (audio && !audio.paused && !audio.ended) {
      audio.pause();
      return;
    }
    if (!audio) {
      status.textContent = 'Loading the audio.';
      audio = create();
    }
    // The smaller controls appear once listening starts, to keep the page quiet.
    back.hidden = speed.parentNode.hidden = false;
    setSpeed();
    var started = audio.play();
    if (started && started.catch) {
      started.catch(function (e) {
        // AbortError only means pause was pressed before the sound began.
        if (e.name !== 'AbortError') failed();
        else status.textContent = '';
      });
    }
  });

  back.addEventListener('click', function () {
    if (audio) audio.currentTime = Math.max(0, audio.currentTime - 15);
  });

  speed.addEventListener('change', setSpeed);

  box.hidden = false;
})();
