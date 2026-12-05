(function(){
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- copy email ---------- */
  var email = "connect.shubhamupadhyay@gmail.com";
  var toast = document.getElementById("toast");
  var toastTimer = null;
  function showToast(msg){
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toast.classList.remove("show"); }, 2400);
  }
  document.getElementById("copyEmail").addEventListener("click", function(){
    function done(){ showToast("Email copied — " + email); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(done, function(){ showToast(email); });
    } else {
      var ta = document.createElement("textarea");
      ta.value = email; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch(e){ showToast(email); }
      document.body.removeChild(ta);
    }
  });

  /* ---------- cursor glow (desktop only) ---------- */
  var glow = document.getElementById("cursorGlow");
  if (finePointer && !reduced) {
    var gx = -600, gy = -600, tx = -600, ty = -600;
    document.addEventListener("mousemove", function(e){
      tx = e.clientX; ty = e.clientY; glow.style.opacity = "1";
    }, { passive: true });
    document.addEventListener("mouseleave", function(){ glow.style.opacity = "0"; });
    (function glowLoop(){
      gx += (tx - gx) * 0.08; gy += (ty - gy) * 0.08;
      glow.style.transform = "translate(" + gx + "px," + gy + "px)";
      requestAnimationFrame(glowLoop);
    })();
  } else {
    glow.style.display = "none";
  }

  /* ---------- reveal on scroll + counters + bars ---------- */
  function animateCount(el){
    var target = parseInt(el.getAttribute("data-target"), 10) || 0;
    if (reduced) { el.textContent = target; return; }
    var start = null, dur = 1400;
    function step(ts){
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counted = new WeakSet();
  if ("IntersectionObserver" in window && !reduced) {
    /* arm the hidden state only now that reveal is guaranteed to run */
    document.querySelectorAll(".reveal").forEach(function(el){ el.classList.add("rv"); });
    /* failsafe: nothing stays hidden if scrolling/IO ever stalls */
    setTimeout(function(){
      document.querySelectorAll(".reveal.rv:not(.in)").forEach(function(el){ el.classList.add("in"); });
      document.querySelectorAll(".bar-fill").forEach(function(f){
        if (!f.style.width) f.style.width = f.getAttribute("data-level") + "%";
      });
      document.querySelectorAll(".count").forEach(function(c){
        if (!counted.has(c)) { counted.add(c); c.textContent = c.getAttribute("data-target"); }
      });
    }, 1600);
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        en.target.querySelectorAll(".count").forEach(function(c){
          if (!counted.has(c)) { counted.add(c); animateCount(c); }
        });
        en.target.querySelectorAll(".bar-fill").forEach(function(f){
          f.style.width = f.getAttribute("data-level") + "%";
        });
        io.unobserve(en.target);
      });
    }, { threshold: 0.18 });
    document.querySelectorAll(".reveal, .counter-card").forEach(function(el){ io.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function(el){ el.classList.add("in"); });
    document.querySelectorAll(".count").forEach(function(c){ c.textContent = c.getAttribute("data-target"); });
    document.querySelectorAll(".bar-fill").forEach(function(f){ f.style.width = f.getAttribute("data-level") + "%"; });
  }
  /* counters live inside hero (not .reveal) — observe their cards too */
  if ("IntersectionObserver" in window && !reduced) {
    var cio = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (!en.isIntersecting) return;
        en.target.querySelectorAll(".count").forEach(function(c){
          if (!counted.has(c)) { counted.add(c); animateCount(c); }
        });
        cio.unobserve(en.target);
      });
    }, { threshold: 0.35 });
    document.querySelectorAll(".counters").forEach(function(el){ cio.observe(el); });
  }

  /* ---------- interactive timeline ---------- */
  function setJob(job, open){
    var body = job.querySelector(".job-body");
    var head = job.querySelector(".job-head");
    job.classList.toggle("open", open);
    head.setAttribute("aria-expanded", open ? "true" : "false");
    body.style.maxHeight = open ? body.scrollHeight + "px" : "0px";
  }
  document.querySelectorAll(".job").forEach(function(job){
    var head = job.querySelector(".job-head");
    if (job.classList.contains("open")) {
      var b = job.querySelector(".job-body");
      b.style.maxHeight = b.scrollHeight + "px";
    }
    head.addEventListener("click", function(){
      var willOpen = !job.classList.contains("open");
      document.querySelectorAll(".job.open").forEach(function(j){ if (j !== job) setJob(j, false); });
      setJob(job, willOpen);
    });
  });
  window.addEventListener("resize", function(){
    document.querySelectorAll(".job.open .job-body").forEach(function(b){ b.style.maxHeight = b.scrollHeight + "px"; });
  });

  /* ---------- hover tilt (desktop only) ---------- */
  if (finePointer && !reduced) {
    document.querySelectorAll(".tilt").forEach(function(card){
      card.addEventListener("mousemove", function(e){
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = "perspective(900px) rotateY(" + (px * 5) + "deg) rotateX(" + (-py * 5) + "deg) translateY(-2px)";
      });
      card.addEventListener("mouseleave", function(){ card.style.transform = ""; });
    });
  }

  /* ---------- nav active state ---------- */
  var navMap = {};
  document.querySelectorAll(".navlink").forEach(function(a){ navMap[a.getAttribute("href").slice(1)] = a; });
  if ("IntersectionObserver" in window) {
    var sio = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting && navMap[en.target.id]) {
          document.querySelectorAll(".navlink").forEach(function(a){ a.classList.remove("active"); });
          navMap[en.target.id].classList.add("active");
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    ["about","experience","skills","credentials","contact"].forEach(function(id){
      var s = document.getElementById(id); if (s) sio.observe(s);
    });
  }

  /* ---------- hero parallax (subtle, desktop) ---------- */
  var heroInner = document.querySelector(".hero-inner");
  if (finePointer && !reduced && heroInner) {
    window.addEventListener("scroll", function(){
      var y = window.scrollY;
      if (y < window.innerHeight) heroInner.style.transform = "translateY(" + (y * 0.12) + "px)";
    }, { passive: true });
  }

  /* ---------- Three.js particle network hero ---------- */
  var canvas = document.getElementById("bg3d");
  var fallback = document.getElementById("heroFallback");
  function killCanvas(){ canvas.style.display = "none"; }
  function webglOK(){
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch(e){ return false; }
  }
  if (!window.THREE || !webglOK()) {
    killCanvas(); /* static starfield fallback stays visible */
  } else {
    try { initScene(); } catch(e){ killCanvas(); }
  }
  function initScene(){
    fallback.style.display = "none";
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.z = 15;

    var COUNT = window.innerWidth < 700 ? 70 : 130;
    var positions = new Float32Array(COUNT * 3);
    var speeds = [];
    for (var i = 0; i < COUNT; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 19;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
      speeds.push(0.002 + Math.random() * 0.006);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    var points = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0x7ef0dd, size: 0.14, transparent: true, opacity: 0.85, sizeAttenuation: true
    }));
    scene.add(points);

    /* connecting lines, rebuilt per frame from nearby pairs */
    var MAXLINKS = COUNT * 4;
    var linePos = new Float32Array(MAXLINKS * 6);
    var lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    var lines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.16
    }));
    scene.add(lines);

    /* a few floating wireframe shapes for depth */
    var shapes = [];
    var shapeGeoA = new THREE.IcosahedronGeometry(1.5, 0);
    var shapeGeoB = new THREE.OctahedronGeometry(1.1, 0);
    var matA = new THREE.MeshBasicMaterial({ color: 0x2dd4bf, wireframe: true, transparent: true, opacity: 0.20 });
    var matB = new THREE.MeshBasicMaterial({ color: 0xe6b34d, wireframe: true, transparent: true, opacity: 0.14 });
    var s1 = new THREE.Mesh(shapeGeoA, matA); s1.position.set(9.5, 3.2, -3); scene.add(s1); shapes.push(s1);
    var s2 = new THREE.Mesh(shapeGeoB, matB); s2.position.set(-10.5, -3.4, -2); scene.add(s2); shapes.push(s2);
    var s3 = new THREE.Mesh(shapeGeoB, matA); s3.position.set(-8.5, 4.4, -5); s3.scale.setScalar(0.6); scene.add(s3); shapes.push(s3);

    var mouseX = 0, mouseY = 0, tX = 0, tY = 0;
    if (finePointer) {
      document.getElementById("hero").addEventListener("mousemove", function(e){
        var r = canvas.getBoundingClientRect();
        tX = ((e.clientX - r.left) / r.width - 0.5) * 2;
        tY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      }, { passive: true });
    }
    function resize(){
      var hero = document.getElementById("hero");
      var w = hero.clientWidth, h = hero.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener("resize", resize);

    var LINK_DIST = 4.6;
    function buildLines(){
      var n = 0;
      for (var a = 0; a < COUNT; a++) {
        for (var b = a + 1; b < COUNT; b++) {
          var dx = positions[a*3] - positions[b*3];
          var dy = positions[a*3+1] - positions[b*3+1];
          var dz = positions[a*3+2] - positions[b*3+2];
          if (dx*dx + dy*dy + dz*dz < LINK_DIST * LINK_DIST && n < MAXLINKS) {
            linePos[n*6]   = positions[a*3];   linePos[n*6+1] = positions[a*3+1]; linePos[n*6+2] = positions[a*3+2];
            linePos[n*6+3] = positions[b*3];   linePos[n*6+4] = positions[b*3+1]; linePos[n*6+5] = positions[b*3+2];
            n++;
          }
        }
      }
      lineGeo.setDrawRange(0, n * 2);
      lineGeo.attributes.position.needsUpdate = true;
    }

    var running = true;
    var heroEl = document.getElementById("hero");
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function(en){ running = en[0].isIntersecting; }, { threshold: 0 }).observe(heroEl);
    }
    var clock = 0;
    function frame(){
      requestAnimationFrame(frame);
      if (!running) return;
      clock += 0.008;
      for (var i = 0; i < COUNT; i++) {
        positions[i * 3 + 1] += Math.sin(clock * 2 + i) * 0.0035 + speeds[i] * 0.35;
        positions[i * 3]     += Math.cos(clock + i * 0.7) * 0.0022;
        if (positions[i * 3 + 1] > 10.5) positions[i * 3 + 1] = -10.5;
      }
      geo.attributes.position.needsUpdate = true;
      buildLines();
      shapes.forEach(function(s, idx){
        s.rotation.x += 0.0016 + idx * 0.0005;
        s.rotation.y += 0.0022 + idx * 0.0004;
      });
      mouseX += (tX - mouseX) * 0.045;
      mouseY += (tY - mouseY) * 0.045;
      camera.position.x = mouseX * 1.6;
      camera.position.y = -mouseY * 1.1;
      camera.lookAt(0, 0, 0);
      points.rotation.z = clock * 0.012;
      renderer.render(scene, camera);
    }
    if (reduced) {
      /* one static frame only */
      buildLines();
      renderer.render(scene, camera);
    } else {
      frame();
    }
  }
})();
