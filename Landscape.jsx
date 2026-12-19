import React, { useRef, useEffect } from "react";
export default function Landscape() {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current.getContext("2d");
    let seed = 4876;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    c.setTransform(2, 0, 0, 2, 0, 0);
    function path(d, col, stroke = 0) {
      let p = new Path2D(d);
      if (stroke) {
        c.strokeStyle = col;
        c.lineWidth = stroke;
        c.stroke(p);
      } else {
        c.fillStyle = col;
        c.fill(p);
      }
    }
    function rect(x, y, w, h, col) {
      c.fillStyle = col;
      c.fillRect(x, y, w, h);
    }
    const base = "#faf9f5",
      dark = "#1c3552";
    rect(0, 0, 820, 236, base);
    let glow = c.createRadialGradient(420, 115, 5, 420, 115, 225);
    glow.addColorStop(0, "#ffdaa2");
    glow.addColorStop(1, base);
    rect(0, 0, 820, 180, glow);
    let sun = c.createLinearGradient(0, 22, 0, 146);
    sun.addColorStop(0, "#f75931");
    sun.addColorStop(1, "#ffad59");
    c.beginPath();
    c.arc(410, 99, 67, 0, Math.PI * 2);
    c.fillStyle = sun;
    c.fill();
    for (let [x, y, l] of [
      [236, 72, 148],
      [266, 75, 75],
      [463, 88, 185],
      [457, 91, 101],
      [337, 104, 65],
      [370, 110, 97],
      [155, 91, 76],
    ])
      rect(x, y, l, rnd() * 2 + 0.6, "#fff5dfbd");
    function hills(points, color, rough, trees = 0) {
      let y = 0;
      for (let i = 1; i < points.length; i++) {
        const [x0, a] = points[i - 1],
          [x1, b] = points[i];
        for (let x = x0; x < x1; x++) {
          y = y * 0.88 + (rnd() - 0.5) * rough;
          let h = a + ((b - a) * (x - x0)) / (x1 - x0) + y;
          rect(x, h, 1.2, 163 - h, color);
          if (trees && rnd() < 0.28) {
            let k = trees * (0.15 + rnd() ** 3);
            for (let j = 0; j < k; j++)
              rect(
                x - j * 0.14 * rnd(),
                h - k + j,
                j * 0.26 * rnd() + 0.6,
                1.5,
                color,
              );
          }
        }
      }
    }
    hills(
      [
        [0, 98],
        [278, 112],
        [331, 90],
        [357, 105],
        [387, 113],
        [430, 132],
        [544, 105],
        [704, 118],
        [820, 108],
      ],
      "#efc49d",
      2,
    );
    hills(
      [
        [0, 132],
        [210, 132],
        [323, 114],
        [408, 144],
        [480, 126],
        [530, 98],
        [561, 85],
        [599, 102],
        [652, 114],
        [820, 124],
      ],
      "#a4afb9",
      2.6,
    );
    hills(
      [
        [0, 101],
        [139, 75],
        [208, 91],
        [265, 120],
        [313, 130],
        [384, 156],
        [461, 140],
        [550, 122],
        [617, 99],
        [675, 110],
        [820, 131],
      ],
      "#617f9a",
      2,
      6,
    );
    hills(
      [
        [0, 108],
        [169, 105],
        [236, 128],
        [286, 141],
        [326, 154],
        [391, 162],
        [476, 159],
        [560, 145],
        [601, 129],
        [701, 107],
        [820, 117],
      ],
      "#314f71",
      1,
      15,
    );
    let water = c.createLinearGradient(0, 160, 0, 231);
    water.addColorStop(0, "#ffe1b9");
    water.addColorStop(1, base);
    rect(0, 161, 820, 75, water);
    for (let i = 0; i < 1750; i++) {
      let x = rnd() * 820,
        y = rnd() * 67;
      rect(
        x,
        161 + y,
        1 + rnd() * 34,
        0.25 + rnd() * 0.9,
        Math.abs(x - 396) < 20 + rnd() * y
          ? rnd() < 0.5
            ? "#ff965a88"
            : "#fffae9"
          : rnd() < 0.7
            ? "#6387a53a"
            : "#fffbea",
      );
    }
    for (let side of [0, 1]) {
      c.save();
      if (side) {
        c.translate(820, 0);
        c.scale(-1, 1);
      }
      for (let i = 0; i < 220; i++) {
        let x = rnd() * 230 + 48,
          h = (285 - x) * 0.45 * (0.18 + rnd() ** 3);
        for (let j = 0; j < h; j++)
          rect(
            x - j * 0.145 * rnd(),
            171 - h + j,
            j * 0.22 * rnd() + 0.7,
            1.8,
            dark,
          );
      }
      path("M0 123L185 154L275 167L325 174L0 179Z", dark);
      for (let j = 0; j < 180; j++) {
        let x = rnd() * 288;
        rect(x, 177 + rnd() * 26 * (1 - x / 304), rnd() * 35, 0.8, dark + "90");
      }
      c.restore();
    }
    path(
      "M303 194L489 194L502 198L300 198Z M329 197h4v14h-4z M480 197h4v13h-4z M366 197h3v16h-3z",
      dark,
    );
    path("M398 194l2-19h6l3 19h-3l-3-13-2 13z", dark);
    path("M397 165q6-6 12 0l4 14-4 1-1-6 1 8h-13l1-10-2 7-3-1Z", "#e75324");
    c.beginPath();
    c.arc(403, 159, 4.2, 0, 7);
    c.fillStyle = dark;
    c.fill();
    for (let [x, y, r] of [
      [528, 42, 8],
      [552, 32, 5],
      [569, 53, 6],
      [510, 61, 4],
      [275, 45, 4],
      [293, 39, 6],
    ])
      path(
        "M" + x + " " + y + "q" + r + " 1 " + r + " 4q3 -5 " + r + " -6",
        dark,
        1.4,
      );
    let im = c.getImageData(0, 0, 1640, 472);
    for (let i = 0; i < im.data.length; i += 4) {
      const x = (i / 4) % 1640,
        y = Math.floor(i / 6560),
        fade = Math.min(1, Math.min(x, 1640 - x) / 430, y / 65, (472 - y) / 73);
      let v = (rnd() - 0.5) * 42;
      for (let k = 0; k < 3; k++) im.data[i + k] += v;
      im.data[i + 3] = 255 * fade * fade * (3 - 2 * fade);
    }
    c.putImageData(im, 0, 0);
  }, []);
  return (
    <canvas
      width="1640"
      height="472"
      ref={ref}
      aria-label="해 질 무렵 호숫가에 서 있는 사람"
    />
  );
}
