(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Keep a stable light theme to avoid dark-mode flash on load.
  document.body.classList.remove("dark");
  

  // Smooth scroll + active nav state
  const navLinks = $$(".nav-link[href^='#']");
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  const setActive = (id) => {
    navLinks.forEach((a) => {
      const href = a.getAttribute("href");
      a.classList.toggle("active", href === `#${id}`);
    });
  };

  // Reveal animations (IntersectionObserver)
  const revealNodes = $$("[data-reveal]");
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
  );
  revealNodes.forEach((n) => revealObserver.observe(n));

  // Count-up metrics
  const metricEls = $$("[data-count]");
  const metricMap = new Map(metricEls.map((el) => [el, Number(el.dataset.count)]));
  const runMetricOnce = new WeakSet();

  const metricObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        if (runMetricOnce.has(el)) return;
        runMetricOnce.add(el);

        const target = metricMap.has(el) ? metricMap.get(el) : 0;
        const decimals = String(target).includes(".") ? String(target).split(".")[1].length : 0;
        const duration = 900;
        const start = performance.now();
        const from = 0;

        const tick = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          const value = from + (target - from) * eased;
          el.textContent = decimals ? value.toFixed(decimals) : String(Math.round(value));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    },
    { threshold: 0.25 }
  );
  metricEls.forEach((el) => metricObserver.observe(el));

  // Active section highlight
  if (sections.length) {
    const activeObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => {
            const ar = typeof a.intersectionRatio === "number" ? a.intersectionRatio : 0;
            const br = typeof b.intersectionRatio === "number" ? b.intersectionRatio : 0;
            return br - ar;
          })[0];
        if (visible && visible.target && visible.target.id) setActive(visible.target.id);
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: [0.02, 0.08, 0.18] }
    );
    sections.forEach((s) => activeObserver.observe(s));
  }

  // Prepare email from contact form (client-side only)
  const contactForm = $("#contactForm");
  const formNote = $("#formNote");
  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const formData = new FormData(contactForm);
      const name = String(formData.get("name") || "").trim();
      const email = String(formData.get("email") || "").trim();
      const message = String(formData.get("message") || "").trim();

      const subject = encodeURIComponent("Portfolio Inquiry - Vineeth Ramesh");
      const body = encodeURIComponent(
        `Hi Vineeth,\n\n${message}\n\nFrom: ${name}\nEmail: ${email}\n\nThanks!`
      );

      const mailto = `mailto:vineeth.artifintell@gmail.com?subject=${subject}&body=${body}`;
      if (formNote) formNote.textContent = "Opening your email client with a prepared message...";
      window.location.href = mailto;
    });
  }

  // Radar chart (no external libs)
  const radarSvg = document.getElementById("radarSvg");
  if (radarSvg) {
    const labels = ["ML", "RAG", "NLP", "Cloud", "MLOps"];
    const values = [90, 80, 85, 78, 86]; // 0-100 scale
    const n = labels.length;
    const max = 100;

    const ns = "http://www.w3.org/2000/svg";
    const cx = 210;
    const cy = 210;
    const R = 170;
    const startDeg = -90;

    const makeEl = (tag, attrs) => {
      const el = document.createElementNS(ns, tag);
      if (attrs) {
        Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
      }
      return el;
    };

    radarSvg.innerHTML = "";
    const groupRadial = makeEl("g", { id: "radarGroupRadial" });
    const groupLabels = makeEl("g", { id: "radarGroupLabels" });

    // Rings
    const rings = 4;
    for (let i = 1; i <= rings; i += 1) {
      groupRadial.appendChild(
        makeEl("circle", {
          class: "radar-ring",
          cx,
          cy,
          r: (R * i) / rings,
        })
      );
    }

    // Spokes
    for (let i = 0; i < n; i += 1) {
      const deg = startDeg + (i * 360) / n;
      const rad = (deg * Math.PI) / 180;
      const x2 = cx + R * Math.cos(rad);
      const y2 = cy + R * Math.sin(rad);
      groupRadial.appendChild(
        makeEl("line", {
          class: "radar-spoke",
          x1: cx,
          y1: cy,
          x2,
          y2,
        })
      );
    }

    // Labels + polygon points + dots
    const points = [];
    for (let i = 0; i < n; i += 1) {
      const deg = startDeg + (i * 360) / n;
      const rad = (deg * Math.PI) / 180;
      const v = Math.max(0, Math.min(max, values[i]));
      const rV = (R * v) / max;

      const x = cx + rV * Math.cos(rad);
      const y = cy + rV * Math.sin(rad);
      points.push([x, y]);

      const lx = cx + (R + 30) * Math.cos(rad);
      const ly = cy + (R + 30) * Math.sin(rad);

      const anchor =
        Math.abs(Math.cos(rad)) < 0.1 ? "middle" : Math.cos(rad) > 0 ? "start" : "end";
      const textBaseline = Math.abs(Math.sin(rad)) < 0.1 ? "middle" : Math.sin(rad) > 0 ? "hanging" : "alphabetic";

      groupLabels.appendChild(
        makeEl("text", {
          class: "radar-label",
          x: lx,
          y: ly,
          "text-anchor": anchor,
          "dominant-baseline": textBaseline,
        })
      ).textContent = labels[i];
    }

    const poly = makeEl("polygon", {
      class: "radar-poly",
      points: points.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" "),
    });
    groupRadial.appendChild(poly);

    points.forEach((p, i) => {
      groupRadial.appendChild(
        makeEl("circle", {
          class: "radar-dot",
          cx: p[0],
          cy: p[1],
          r: 5,
          style: `--i:${i}`,
        })
      );
    });

    radarSvg.appendChild(groupRadial);
    radarSvg.appendChild(groupLabels);

    // Drag-to-rotate: rotate only the radial layer (polygon/spokes/dots),
    // keep labels readable.
    let dragging = false;
    let startX = 0;
    let baseAngle = 0;
    let currentAngle = 0;

    const setRotation = (angle) => {
      currentAngle = angle;
      groupRadial.setAttribute("transform", `rotate(${currentAngle} ${cx} ${cy})`);
    };

    radarSvg.style.cursor = "grab";
    const onPointerDown = (e) => {
      dragging = true;
      startX = e.clientX;
      baseAngle = currentAngle;
      radarSvg.style.cursor = "grabbing";
      if (e.pointerId != null && radarSvg.setPointerCapture) {
        try {
          radarSvg.setPointerCapture(e.pointerId);
        } catch (err) {}
      }
    };

    const onPointerMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const angle = baseAngle + dx * 0.15; // sensitivity
      setRotation(angle);
    };

    const onPointerUp = () => {
      dragging = false;
      radarSvg.style.cursor = "grab";
    };

    radarSvg.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // Initialize rotation
    setRotation(0);
  }

  // Heatmap (interactive)
  const heatmapSvg = document.getElementById("heatmapSvg");
  const heatmapTooltip = document.getElementById("heatmapTooltip");
  if (heatmapSvg && heatmapTooltip) {
    const labelsRows = ["ML", "NLP", "Vision", "RAG", "MLOps", "Analytics"];
    const labelsCols = ["Data", "Features", "Training", "Deploy", "Ops", "Monitoring", "A/B", "Insights"];
    // 0-100 values
    const data = [
      [92, 78, 88, 74, 60, 68, 82, 70],
      [70, 60, 85, 66, 55, 62, 74, 80],
      [65, 58, 72, 60, 50, 56, 68, 62],
      [85, 75, 80, 72, 62, 70, 78, 74],
      [78, 66, 74, 90, 88, 80, 76, 70],
      [72, 70, 76, 68, 60, 75, 82, 90],
    ];

    const ns = "http://www.w3.org/2000/svg";
    heatmapSvg.innerHTML = "";

    const wrap = heatmapSvg.closest(".heatmap-wrap") || heatmapSvg.parentElement;

    const cellW = 70;
    const cellH = 45;
    const left = 130;
    const top = 60;
    const cols = labelsCols.length;
    const rows = labelsRows.length;

    const max = 100;

    const cLight = [235, 249, 246]; // #ebf9f6-ish
    const cDark = [54, 129, 108]; // #36816c-ish

    const lerp = (a, b, t) => a + (b - a) * t;
    const colorFor = (value) => {
      const t = Math.pow(Math.max(0, Math.min(1, value / max)), 0.75);
      const r = Math.round(lerp(cLight[0], cDark[0], t));
      const g = Math.round(lerp(cLight[1], cDark[1], t));
      const b = Math.round(lerp(cLight[2], cDark[2], t));
      return `rgb(${r},${g},${b})`;
    };

    const makeEl = (tag, attrs) => {
      const el = document.createElementNS(ns, tag);
      if (attrs) Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
      return el;
    };

    // Column labels
    for (let c = 0; c < cols; c += 1) {
      const x = left + c * cellW + cellW / 2;
      const y = top - 18;
      heatmapSvg.appendChild(
        makeEl("text", {
          x,
          y,
          class: "heatmap-legend",
          "text-anchor": "middle",
        })
      ).textContent = labelsCols[c];
    }

    // Row labels
    for (let r = 0; r < rows; r += 1) {
      const x = left - 14;
      const y = top + r * cellH + cellH / 2 + 5;
      const t = heatmapSvg.appendChild(
        makeEl("text", {
          x,
          y,
          class: "heatmap-legend",
          "text-anchor": "end",
        })
      );
      t.textContent = labelsRows[r];
    }

    // Draw cells
    const cells = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const v = data[r][c];
        const x = left + c * cellW;
        const y = top + r * cellH;

        const rect = makeEl("rect", {
          x,
          y,
          width: cellW - 10,
          height: cellH - 10,
          rx: 12,
          ry: 12,
          fill: colorFor(v),
          opacity: "0",
          "data-r": String(r),
          "data-c": String(c),
          "data-v": String(v),
        });

        // Hover + click interactivity
        rect.style.cursor = "pointer";
        rect.addEventListener("pointerenter", () => {
          rect.setAttribute("stroke", "rgba(54,129,108,.65)");
          rect.setAttribute("stroke-width", "2");
          if (!pinned) showTooltip(r, c, v, rect);
        });
        rect.addEventListener("pointermove", (e) => {
          if (!pinned) moveTooltip(e);
        });
        rect.addEventListener("pointerleave", () => {
          rect.removeAttribute("stroke");
          rect.removeAttribute("stroke-width");
          if (!pinned) hideTooltip();
        });

        rect.addEventListener("pointerdown", (e) => {
          // toggle pin
          if (pinned && pinned.r === r && pinned.c === c) {
            pinned = null;
            hideTooltip();
            return;
          }
          pinned = { r, c, v };
          showTooltip(r, c, v, rect);
          moveTooltip(e);
        });

        cells.push(rect);
        heatmapSvg.appendChild(rect);
      }
    }

    // Simple reveal animation
    const t0 = performance.now();
    cells.forEach((rect, i) => {
      const delay = i * 12;
      setTimeout(() => {
        rect.style.transition = "opacity .35s ease";
        rect.setAttribute("opacity", "1");
      }, delay);
    });

    // Tooltip helpers
    let pinned = null;

    const hideTooltip = () => {
      heatmapTooltip.classList.remove("is-visible");
      heatmapTooltip.style.opacity = "";
    };

    const showTooltip = (r, c, v, targetRect) => {
      const row = labelsRows[r];
      const col = labelsCols[c];
      heatmapTooltip.innerHTML = `<strong>${row}</strong> • ${col}<br/>Score: <strong>${v}</strong>/100`;
      heatmapTooltip.dataset.r = String(r);
      heatmapTooltip.dataset.c = String(c);
      heatmapTooltip.classList.add("is-visible");
    };

    const moveTooltip = (e) => {
      if (!wrap) return;
      const wrapRect = wrap.getBoundingClientRect();
      const x = e.clientX - wrapRect.left;
      const y = e.clientY - wrapRect.top;

      // Keep tooltip inside the heatmap area
      const ttW = heatmapTooltip.offsetWidth || 260;
      const ttH = heatmapTooltip.offsetHeight || 70;
      const maxX = wrapRect.width - ttW - 8;
      const maxY = wrapRect.height - ttH - 8;
      const leftPx = Math.max(8, Math.min(maxX, x));
      const topPx = Math.max(8, Math.min(maxY, y));

      heatmapTooltip.style.left = `${leftPx}px`;
      heatmapTooltip.style.top = `${topPx}px`;
      heatmapTooltip.style.transform = "translate(0, 0)";
      heatmapTooltip.style.opacity = "1";
    };

    // Initial state
    hideTooltip();
  }

  // Interactive Neural Network
  const networkSvg = document.getElementById("networkSvg");
  if (networkSvg) {
    const ns = "http://www.w3.org/2000/svg";
    networkSvg.innerHTML = "";

    const vb = networkSvg.viewBox && networkSvg.viewBox.baseVal ? networkSvg.viewBox.baseVal : { width: 900, height: 520 };
    const W = vb.width || 900;
    const H = vb.height || 520;

    const makeEl = (tag, attrs) => {
      const el = document.createElementNS(ns, tag);
      if (attrs) Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
      return el;
    };

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const clientToSvg = (clientX, clientY) => {
      const rect = networkSvg.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * W;
      const y = ((clientY - rect.top) / rect.height) * H;
      return { x, y };
    };

    const sigmoid = (x) => 1 / (1 + Math.exp(-x));
    const lerp = (a, b, t) => a + (b - a) * t;

    // 3-layer network: Inputs -> Hidden -> Output
    const inputLabels = ["ML", "RAG", "NLP", "Cloud", "MLOps"];
    const hiddenCount = 6;
    const outputLabels = ["Agentic Ready", "Latency", "Uptime"];

    // Fixed weights (deterministic, no RNG needed)
    const w1 = inputLabels.map((_, j) =>
      hiddenCount
        ? Array.from({ length: hiddenCount }, (_, i) => {
            // small structured weights
            const base = (j + 1) * (i + 2);
            return (base % 11) / 8 - 0.6; // roughly [-0.6, +0.8]
          })
        : []
    );
    const w2 = Array.from({ length: hiddenCount }, (_, i) =>
      outputLabels.map((__, k) => {
        const base = (i + 3) * (k + 4);
        return (base % 13) / 9 - 0.55;
      })
    );

    // Positions
    const xInput = W * 0.18;
    const xHidden = W * 0.50;
    const xOutput = W * 0.82;

    const yPad = 70;
    const available = H - yPad * 2;

    const inputNodes = inputLabels.map((label, j) => {
      const y = yPad + (available * j) / (inputLabels.length - 1);
      return { id: `in-${j}`, label, j, x: xInput, y, activation: 0, yBase: y, radius: 22 };
    });
    const hiddenNodes = Array.from({ length: hiddenCount }, (_, i) => {
      const y = yPad + (available * i) / (hiddenCount - 1);
      return { id: `h-${i}`, i, x: xHidden, y, activation: 0, yBase: y, radius: 17 };
    });
    const outputNodes = outputLabels.map((label, k) => {
      const y = yPad + (available * k) / (outputLabels.length - 1);
      return { id: `out-${k}`, label, k, x: xOutput, y, activation: 0, yBase: y, radius: 22 };
    });

    // Groups
    const gEdges = makeEl("g", { id: "nnEdges" });
    const gNodes = makeEl("g", { id: "nnNodes" });
    networkSvg.appendChild(gEdges);
    networkSvg.appendChild(gNodes);

    // Edge elements
    const nnEdges1 = []; // input->hidden
    const nnEdges2 = []; // hidden->output

    inputNodes.forEach((inN) => {
      hiddenNodes.forEach((hN) => {
        const line = makeEl("line", { class: "network-edge" });
        gEdges.appendChild(line);
        nnEdges1.push({ el: line, inN, hN });
      });
    });
    hiddenNodes.forEach((hN) => {
      outputNodes.forEach((outN) => {
        const line = makeEl("line", { class: "network-edge" });
        gEdges.appendChild(line);
        nnEdges2.push({ el: line, hN, outN });
      });
    });

    // Node elements + interactions
    const renderPositions = () => {
      // edges
      nnEdges1.forEach(({ el, inN, hN }) => {
        el.setAttribute("x1", inN.x);
        el.setAttribute("y1", inN.y);
        el.setAttribute("x2", hN.x);
        el.setAttribute("y2", hN.y);
      });
      nnEdges2.forEach(({ el, hN, outN }) => {
        el.setAttribute("x1", hN.x);
        el.setAttribute("y1", hN.y);
        el.setAttribute("x2", outN.x);
        el.setAttribute("y2", outN.y);
      });

      // nodes
      inputNodes.forEach((n) => {
        const refs = nodeEls.get(n.id);
        refs.circle.setAttribute("cx", n.x);
        refs.circle.setAttribute("cy", n.y);
        if (refs.label) {
          refs.label.setAttribute("x", n.x);
          refs.label.setAttribute("y", n.y - (n.radius + 8));
        }
      });
      hiddenNodes.forEach((n) => {
        const refs = nodeEls.get(n.id);
        refs.circle.setAttribute("cx", n.x);
        refs.circle.setAttribute("cy", n.y);
      });
      outputNodes.forEach((n) => {
        const refs = nodeEls.get(n.id);
        refs.circle.setAttribute("cx", n.x);
        refs.circle.setAttribute("cy", n.y);
        if (refs.label) {
          refs.label.setAttribute("x", n.x);
          refs.label.setAttribute("y", n.y - (n.radius + 8));
        }
      });
    };

    const nodeEls = new Map();
    const nodeColorOff = "rgba(54,129,108,.55)";
    const nodeColorOn = "rgba(54,129,108,.98)";

    const createNode = (n, showLabel) => {
      const group = makeEl("g", { "data-node": n.id });
      const circle = makeEl("circle", { class: "network-node", cx: n.x, cy: n.y, r: n.radius });
      circle.setAttribute("fill", nodeColorOff);
      circle.style.cursor = "pointer";

      group.appendChild(circle);

      let label = null;
      if (showLabel) {
        label = makeEl("text", {
          class: "network-node-label",
          x: n.x,
          y: n.y - (n.radius + 8),
          "text-anchor": "middle",
        });
        label.textContent = n.label;
        group.appendChild(label);
      }

      gNodes.appendChild(group);
      nodeEls.set(n.id, { group, circle, label });
    };

    inputNodes.forEach((n) => createNode(n, false));
    hiddenNodes.forEach((n) => createNode(n, false));
    outputNodes.forEach((n) => createNode(n, false));

    // Drag (reposition vertically only)
    let dragging = null; // { id, offsetY }
    const onPointerDown = (e) => {
      const target = e.target;
      if (!target || !target.closest) return;
      const g = target.closest("g[data-node]");
      if (!g) return;
      const id = g.getAttribute("data-node");
      const all = [...inputNodes, ...hiddenNodes, ...outputNodes];
      const node = all.find((n) => n.id === id);
      if (!node) return;

      const pt = clientToSvg(e.clientX, e.clientY);
      dragging = { id, offsetY: node.y - pt.y };
      target.style.cursor = "grabbing";
    };

    const onPointerMove = (e) => {
      if (!dragging) return;
      const pt = clientToSvg(e.clientX, e.clientY);
      const node = [...inputNodes, ...hiddenNodes, ...outputNodes].find((n) => n.id === dragging.id);
      if (!node) return;
      node.y = clamp(pt.y + dragging.offsetY, 50, H - 50);
      renderPositions();
    };

    const onPointerUp = () => {
      if (!dragging) return;
      dragging = null;
      // leave cursor styling to clicks
    };

    networkSvg.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // Click: toggle input activation + forward pass
    inputNodes.forEach((n) => {
      const refs = nodeEls.get(n.id);
      refs.circle.addEventListener("click", (e) => {
        e.stopPropagation();
        n.activation = n.activation > 0.5 ? 0 : 1;
        forwardAndAnimate();
      });
      refs.circle.setAttribute("fill", n.activation > 0.5 ? nodeColorOn : nodeColorOff);
    });

    const computeForward = () => {
      // hidden
      hiddenNodes.forEach((hN, i) => {
        let sum = 0;
        inputNodes.forEach((inN, j) => {
          sum += inN.activation * w1[j][i];
        });
        hN.activation = sigmoid(sum);
      });
      // output
      outputNodes.forEach((outN, k) => {
        let sum = 0;
        hiddenNodes.forEach((hN, i) => {
          sum += hN.activation * w2[i][k];
        });
        outN.activation = sigmoid(sum);
      });
    };

    const applyActivationsToUI = (t) => {
      // Edge intensity from activations (simple)
      nnEdges1.forEach(({ el, inN, hN, }, idx) => {
        const a = inN.activation * hN.activation;
        const alpha = clamp(0.12 + a * 0.85, 0.12, 0.95);
        el.style.stroke = `rgba(54,129,108,${alpha})`;
        el.style.strokeWidth = `${lerp(1.5, 3.2, a)}`;
      });
      nnEdges2.forEach(({ el, hN, outN }) => {
        const a = hN.activation * outN.activation;
        const alpha = clamp(0.12 + a * 0.85, 0.12, 0.95);
        el.style.stroke = `rgba(54,129,108,${alpha})`;
        el.style.strokeWidth = `${lerp(1.5, 3.2, a)}`;
      });

      // Nodes
      inputNodes.forEach((n) => {
        const refs = nodeEls.get(n.id);
        const a = n.activation;
        refs.circle.setAttribute("fill", `rgba(54,129,108,${lerp(0.55, 0.98, a)})`);
        refs.circle.setAttribute("r", n.radius + 2.5 * a);
      });
      hiddenNodes.forEach((n) => {
        const refs = nodeEls.get(n.id);
        const a = n.activation;
        refs.circle.setAttribute("fill", `rgba(54,129,108,${lerp(0.35, 0.92, a)})`);
        refs.circle.setAttribute("r", n.radius + 1.8 * a);
      });
      outputNodes.forEach((n) => {
        const refs = nodeEls.get(n.id);
        const a = n.activation;
        refs.circle.setAttribute("fill", `rgba(54,129,108,${lerp(0.55, 0.98, a)})`);
        refs.circle.setAttribute("r", n.radius + 2.5 * a);
      });
    };

    

    const forwardAndAnimate = () => {
      // capture current activations
      const prevIn = inputNodes.map((n) => n.activation);
      const prevH = hiddenNodes.map((n) => n.activation);
      const prevOut = outputNodes.map((n) => n.activation);

      computeForward();
      const nextH = hiddenNodes.map((n) => n.activation);
      const nextOut = outputNodes.map((n) => n.activation);

      const duration = 650;
      const start = performance.now();
      const tick = (now) => {
        const t = clamp((now - start) / duration, 0, 1);

        // Tween hidden + output only; inputs already updated
        hiddenNodes.forEach((hN, i) => {
          hN.activation = lerp(prevH[i], nextH[i], t);
        });
        outputNodes.forEach((oN, k) => {
          oN.activation = lerp(prevOut[k], nextOut[k], t);
        });

        applyActivationsToUI(t);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    // Initial layout and default forward pass
    renderPositions();
    // Start with a couple of inputs on
    inputNodes.forEach((n, idx) => {
      n.activation = idx % 2 === 0 ? 1 : 0;
      const refs = nodeEls.get(n.id);
      refs.circle.setAttribute("fill", nodeColorOff);
    });
    computeForward();
    applyActivationsToUI(1);
  }
})();

