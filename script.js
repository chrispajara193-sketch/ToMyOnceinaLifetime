(() => {
  // ==================================================
  // ✏️ 1. EDIT YOUR SONG, LETTER & COUNTDOWN HERE
  // ==================================================
  const YOUTUBE_URL = "https://www.youtube.com/watch?v=QN4AXELaVXY&list=RDQN4AXELaVXY&start_radio=1";

  // Clean title & singer shown on the vinyl pill (leave "" to auto-fill from YouTube)
  const SONG_TITLE = "Sol at Luna";
  const SONG_ARTIST = "Geiko";

  const MUSIC_VOLUME = 45;  // 0 to 100
  const START_SECONDS = 0;  // Skip intro seconds if you want

  const LETTER = {
    to: "My Once In A Lifetime",
    dateLabel: "New Year's Eve • 2026 → 2027",
    defaultGreeting: "To you,",
    paragraphs: [
      "As the sky gets ready to light up for 2027, I found myself looking back on the people who mattered deeply to me—and you were one of them.",
      "Things may have changed, and life may have carried us down different paths, but that doesn't erase the warmth, the laughter, or the parts of me that grew because I once knew you.",
      "This isn't a message asking for anything back. I just wanted to carry zero bitterness into the new year, and let you know that I still wish you well—sincerely and quietly.",
      "May 2027 be gentle with your heart. May it bring you quiet mornings, genuine peace, and people who love you the way you deserve to be loved.",
    ],
    newYearWish: "Happy New Year 2027. Wishing you light, peace, and everything good ahead.",
    closing: "With gratitude for what once was,",
    from: "Me",
    ps: "You don't have to reply. Just take care of yourself this year.",
  };

  // Counts down to Jan 1, 2027 midnight in the visitor's local time.
  // To lock it to Philippine Time (+08:00), swap this line for:
  // const TARGET_TIME = new Date("2027-01-01T00:00:00+08:00").getTime();
  const TARGET_TIME = new Date(2027, 0, 1, 0, 0, 0).getTime();
  // ==================================================

  const params = new URLSearchParams(window.location.search);
  const urlTo = (params.get("to") || "").trim();
  const recipient = urlTo || LETTER.to.trim();

  const els = {
    envelopeView: document.getElementById("envelope-view"),
    openBtn: document.getElementById("open-btn"),
    nyKicker: document.getElementById("ny-kicker"),
    miniCountdown: document.getElementById("mini-countdown"),
    cdDaysWrap: document.getElementById("cd-days-wrap"),
    cdDaysSep: document.getElementById("cd-days-sep"),
    cdDays: document.getElementById("cd-days"),
    cdHours: document.getElementById("cd-hours"),
    cdMinutes: document.getElementById("cd-minutes"),
    cdSeconds: document.getElementById("cd-seconds"),
    midnightNote: document.getElementById("midnight-note"),
    envFor: document.getElementById("env-for"),
    envHint: document.getElementById("env-hint"),
    letterView: document.getElementById("letter-view"),
    letterDate: document.getElementById("letter-date"),
    letterGreeting: document.getElementById("letter-greeting"),
    letterBody: document.getElementById("letter-body"),
    letterNyWish: document.getElementById("letter-ny-wish"),
    letterClosing: document.getElementById("letter-closing"),
    letterFrom: document.getElementById("letter-from"),
    letterPs: document.getElementById("letter-ps"),
    closeBtn: document.getElementById("close-btn"),
    vinylPlayer: document.getElementById("vinyl-player"),
    songTitle: document.getElementById("song-title"),
    songArtist: document.getElementById("song-artist"),
    ytError: document.getElementById("yt-error"),
  };

  // Populate letter text safely
  if (recipient) {
    els.envFor.textContent = `A quiet note for ${recipient}`;
    els.letterGreeting.textContent = `Dear ${recipient},`;
    document.title = `For ${recipient} • 2027`;
  } else {
    els.letterGreeting.textContent = LETTER.defaultGreeting;
  }

  els.letterDate.textContent = LETTER.dateLabel;
  els.letterNyWish.textContent = LETTER.newYearWish;
  els.letterClosing.textContent = LETTER.closing;
  els.letterFrom.textContent = LETTER.from;

  LETTER.paragraphs.forEach((text, index) => {
    const p = document.createElement("p");
    p.textContent = text;
    p.style.animationDelay = `${0.22 + index * 0.14}s`;
    els.letterBody.appendChild(p);
  });

  if (LETTER.ps.trim()) {
    els.letterPs.textContent = `P.S. ${LETTER.ps.trim()}`;
    els.letterPs.classList.remove("hidden");
  }

  // ==================================================
  // 2. MINIMAL SPINNING VINYL + SMART AUTOPLAY
  // ==================================================
  function extractYouTubeId(input) {
    if (!input) return "";
    const trimmed = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|music\.youtube\.com\/watch\?(?:.*&)?v=)([a-zA-Z0-9_-]{11})/
    );
    return match ? match[1] : "";
  }

  const videoId = extractYouTubeId(YOUTUBE_URL);
  let ytPlayer = null;
  let ytReady = false;
  let isPlaying = false;
  let isMutedAutoplay = false;
  let userPaused = false;
  let gestureListenerAttached = false;

  let displayTitle = SONG_TITLE.trim() || "Our Song";
  let displayArtist = SONG_ARTIST.trim() || "";
  els.songTitle.textContent = displayTitle;
  els.songArtist.textContent = displayArtist;

  function setPlayingUI(playing) {
    isPlaying = playing;
    if (playing) {
      els.vinylPlayer.classList.add("is-playing");
    } else {
      els.vinylPlayer.classList.remove("is-playing");
    }
    els.songArtist.textContent = displayArtist;
  }

  function syncMetadataFromYouTube() {
    if (!ytPlayer || typeof ytPlayer.getVideoData !== "function") return;
    const data = ytPlayer.getVideoData();
    if (!data) return;
    if (!SONG_TITLE.trim() && data.title) {
      displayTitle = data.title;
      els.songTitle.textContent = displayTitle;
    }
    if (!SONG_ARTIST.trim() && data.author) {
      displayArtist = data.author.replace(/ - Topic$/i, "");
      els.songArtist.textContent = displayArtist;
    }
  }

  function unmuteAndPlay() {
    if (!ytReady || !ytPlayer) return;
    userPaused = false;
    try {
      ytPlayer.unMute();
      ytPlayer.setVolume(MUSIC_VOLUME);
      if (ytPlayer.getPlayerState() !== YT.PlayerState.PLAYING) {
        ytPlayer.playVideo();
      }
      // Verify it actually unmuted
      setTimeout(() => {
        if (ytPlayer && typeof ytPlayer.isMuted === "function" && !ytPlayer.isMuted()) {
          isMutedAutoplay = false;
          removeFirstGestureUnlock();
          els.songArtist.textContent = displayArtist;
        }
      }, 200);
    } catch (err) {
      console.warn("YouTube unmute error:", err);
    }
  }

  function removeFirstGestureUnlock() {
    if (!gestureListenerAttached) return;
    gestureListenerAttached = false;
    document.removeEventListener("click", onFirstGesture);
    document.removeEventListener("touchend", onFirstGesture);
    document.removeEventListener("keydown", onFirstGesture);
  }

  function onFirstGesture(e) {
    if (e.target && e.target.closest("#vinyl-player")) return;
    unmuteAndPlay();
  }

  function attachFirstGestureUnlock() {
    if (gestureListenerAttached || userPaused) return;
    gestureListenerAttached = true;
    document.addEventListener("click", onFirstGesture, { passive: true });
    document.addEventListener("touchend", onFirstGesture, { passive: true });
    document.addEventListener("keydown", onFirstGesture, { passive: true });
  }

  if (!videoId) {
    els.vinylPlayer.classList.add("hidden");
  } else {
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);

    const playerVars = {
      autoplay: 1,
      controls: 0,
      disablekb: 1,
      loop: 1,
      playlist: videoId,
      start: START_SECONDS,
      modestbranding: 1,
      rel: 0,
      playsinline: 1,
    };

    if (window.location.protocol.startsWith("http")) {
      playerVars.origin = window.location.origin;
    }

    window.onYouTubeIframeAPIReady = () => {
      ytPlayer = new YT.Player("yt-player", {
        videoId,
        playerVars,
        events: {
          onReady: () => {
            ytReady = true;
            syncMetadataFromYouTube();
            attachFirstGestureUnlock();

            // 1) Try unmuted autoplay first
            ytPlayer.setVolume(MUSIC_VOLUME);
            ytPlayer.playVideo();

            // 2) If browser blocked unmuted sound, start muted so the disc spins right away
            //    and unmute automatically on the very first click/tap anywhere
            setTimeout(() => {
              if (!isPlaying && !userPaused) {
                isMutedAutoplay = true;
                ytPlayer.mute();
                ytPlayer.playVideo();
              }
            }, 500);
          },
          onStateChange: (e) => {
            syncMetadataFromYouTube();
            if (e.data === YT.PlayerState.PLAYING) {
              setPlayingUI(true);
              if (!ytPlayer.isMuted()) {
                isMutedAutoplay = false;
                removeFirstGestureUnlock();
              }
            } else if (e.data === YT.PlayerState.PAUSED) {
              setPlayingUI(false);
            } else if (e.data === YT.PlayerState.ENDED) {
              ytPlayer.seekTo(START_SECONDS, true);
              ytPlayer.playVideo();
            }
          },
          onError: (e) => {
            removeFirstGestureUnlock();
            els.vinylPlayer.classList.add("hidden");
            if (e.data === 101 || e.data === 150) {
              els.ytError.textContent = "This YouTube video doesn't allow embedding. Try a lyric or audio upload instead.";
              els.ytError.classList.remove("hidden");
            }
          },
        },
      });
    };
  }

  // Click vinyl disc: if silently autoplaying, unmute instead of pausing
  els.vinylPlayer.addEventListener("click", (e) => {
    e.stopPropagation();
    removeFirstGestureUnlock();
    if (!ytReady || !ytPlayer) return;

    if (isMutedAutoplay || ytPlayer.isMuted()) {
      userPaused = false;
      unmuteAndPlay();
    } else if (isPlaying) {
      userPaused = true;
      ytPlayer.pauseVideo();
      setPlayingUI(false);
    } else {
      userPaused = false;
      unmuteAndPlay();
    }
  });

  // Open / fold letter transitions
  els.openBtn.addEventListener("click", () => {
    removeFirstGestureUnlock();
    if (!userPaused) unmuteAndPlay();

    els.envelopeView.classList.add("fade-out");
    setTimeout(() => {
      els.envelopeView.classList.add("hidden");
      els.envelopeView.classList.remove("fade-out");
      els.letterView.classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 420);
  });

  els.closeBtn.addEventListener("click", () => {
    els.letterView.classList.add("fade-out");
    setTimeout(() => {
      els.letterView.classList.add("hidden");
      els.letterView.classList.remove("fade-out");
      els.envelopeView.classList.remove("hidden");
    }, 380);
  });

  // ==================================================
  // 3. COUNTDOWN TO 2027
  // ==================================================
  let isNewYear = false;

  function pad(n) {
    return String(Math.max(0, Math.floor(n))).padStart(2, "0");
  }

  function enterNewYear() {
    isNewYear = true;
    document.body.classList.add("is-2027");
    els.nyKicker.textContent = "Welcome to the new year";
    els.miniCountdown.classList.add("hidden");
    els.midnightNote.classList.remove("hidden");
    els.envHint.textContent = "As the year begins, I still wanted to leave this here.";
    els.letterDate.textContent = "January 1, 2027 • Happy New Year";
    launchGentleVolley(6);
  }

  function updateCountdown() {
    const diff = TARGET_TIME - Date.now();
    if (diff <= 0) {
      if (!isNewYear) enterNewYear();
      return;
    }

    const totalSec = Math.floor(diff / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;

    if (d === 0) {
      els.cdDaysWrap.classList.add("hidden");
      els.cdDaysSep.classList.add("hidden");
    } else {
      els.cdDaysWrap.classList.remove("hidden");
      els.cdDaysSep.classList.remove("hidden");
      els.cdDays.textContent = pad(d);
    }

    els.cdHours.textContent = pad(h);
    els.cdMinutes.textContent = pad(m);
    els.cdSeconds.textContent = pad(s);
  }

  updateCountdown();
  setInterval(updateCountdown, 500);

  // ==================================================
  // 4. NIGHT SKY + SOFT CHAMPAGNE & ROSE FIREWORKS
  // ==================================================
  const canvas = document.getElementById("sky-canvas");
  const ctx = canvas.getContext("2d");

  let w = window.innerWidth;
  let h = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let stars = [];
  const rockets = [];
  const sparks = [];

  const PALETTES = [
    ["#fff3d6", "#f0c98d", "#d89f63"],
    ["#ffe8d6", "#e8b4a0", "#c98b85"],
    ["#fefae0", "#e6cc8f", "#c2a878"],
    ["#f8edeb", "#f2c6c2", "#e8b48a"],
  ];

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const starCount = Math.min(130, Math.floor((w * h) / 9000));
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.88,
      r: Math.random() * 1.4 + 0.25,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.01 + 0.004,
    }));
  }

  function launchFirework(targetX, targetY) {
    if (rockets.length >= 12) return;
    const startX = targetX !== undefined ? targetX + rand(-40, 40) : rand(w * 0.1, w * 0.9);
    const tx = targetX !== undefined ? targetX : startX + rand(-w * 0.1, w * 0.1);
    const ty = targetY !== undefined ? targetY : rand(h * 0.12, h * 0.44);

    const angle = Math.atan2(ty - (h + 10), tx - startX);
    const dist = Math.hypot(tx - startX, ty - (h + 10));
    const speed = Math.min(13, Math.max(7.2, dist * 0.018));

    const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    rockets.push({
      x: startX,
      y: h + 10,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      ty,
      palette,
      color: palette[0],
      trail: [],
    });
  }

  function explode(x, y, palette) {
    if (sparks.length > 900) return;
    const count = isNewYear ? 58 : 42;
    const isWillow = Math.random() < 0.45;

    for (let i = 0; i < count; i++) {
      const angle = isWillow ? rand(0, Math.PI * 2) : (Math.PI * 2 * i) / count + rand(-0.08, 0.08);
      const speed = isWillow ? rand(1.1, 4.6) : rand(2.2, 4.8);
      const color = palette[Math.floor(Math.random() * palette.length)];

      sparks.push({
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        alpha: rand(0.65, 0.95),
        decay: isWillow ? rand(0.006, 0.011) : rand(0.01, 0.017),
        gravity: isWillow ? 0.055 : 0.04,
        friction: isWillow ? 0.978 : 0.968,
        size: rand(1.2, 2.2),
      });
    }
  }

  function launchGentleVolley(count) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => launchFirework(), i * 380);
    }
  }

  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, .envelope-card, .letter-paper, .vinyl-player, .yt-error")) return;
    launchFirework(e.clientX, e.clientY);
  });

  let lastLaunch = 0;

  function animate(ts) {
    requestAnimationFrame(animate);

    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 0.2;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = "source-over";
    for (const s of stars) {
      s.phase += s.speed;
      const a = 0.16 + 0.55 * (0.5 + 0.5 * Math.sin(s.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = "#fff5e4";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const interval = isNewYear ? 850 : 1750;
    if (ts - lastLaunch > interval + Math.random() * (isNewYear ? 600 : 1200)) {
      lastLaunch = ts;
      launchFirework();
      if (isNewYear && Math.random() < 0.45) {
        setTimeout(() => launchFirework(), 260);
      }
    }

    ctx.globalCompositeOperation = "lighter";

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 6) r.trail.shift();

      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.04;

      if (r.trail.length > 1) {
        ctx.globalAlpha = 0.65;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(r.trail[0].x, r.trail[0].y);
        for (let j = 1; j < r.trail.length; j++) ctx.lineTo(r.trail[j].x, r.trail[j].y);
        ctx.stroke();
      }

      if (r.y <= r.ty || r.vy >= -0.6) {
        explode(r.x, r.y, r.palette);
        rockets.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.px = p.x;
      p.py = p.y;
      p.vx *= p.friction;
      p.vy *= p.friction;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;

      if (p.alpha <= 0.02 || p.y > h + 30) {
        sparks.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  window.addEventListener("resize", resize);
  resize();
  launchGentleVolley(2);
  requestAnimationFrame(animate);
})();
