#!/usr/bin/env node
/**
 * Asset downloader for the Danphe Health site replica.
 * Downloads every image / font / texture from the reference origin and
 * stores it under public/ with deterministic local paths.
 *
 * Usage: node scripts/download-assets.mjs [--origin https://b1nu460vc2f1-d.space-z.ai]
 */
import { mkdir, writeFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PUBLIC = path.join(ROOT, "public");
const ORIGIN = process.argv.includes("--origin")
  ? process.argv[process.argv.indexOf("--origin") + 1]
  : "https://b1nu460vc2f1-d.space-z.ai";

/** [remotePath, localPath] */
const ASSETS = [
  // Brand / page images
  ["frontend/img/logo.png", "images/brand/logo.png"],
  ["frontend/img/about-img.png", "images/about/about-img.png"],
  ["frontend/img/doctor.png", "images/home/doctor.png"],
  ["favicon.ico", "favicon.ico"],

  // Globe textures
  ["textures/earth-day-hd.jpg", "images/globe/earth-day-hd.jpg"],
  ["textures/earth-day.jpg", "images/globe/earth-day.jpg"],

  // Module icons (SVG)
  ["storage/uploads/o8LhlIHosonN1ss1Xbnx4BuPQIH2j5kTJLsqkWUF.svg", "images/modules/icons/patient-administration.svg"],
  ["storage/uploads/1FLzrtg52EKgMbKXaPPcngIBl8ThbVT5f93VKn5U.svg", "images/modules/icons/opd-management.svg"],
  ["storage/uploads/JZb6vJSIzCQZjvPUKBy1ds3KmAL8FMlvVL1XhtV7.svg", "images/modules/icons/ipd-management.svg"],
  ["storage/uploads/CACHu7gc6zeiiyuUvDBzfZIn2tBT51gzsKA0wpLj.svg", "images/modules/icons/ot-management.svg"],
  ["storage/uploads/aSIoLyT5ERWOjXCnvgrP9PKL5797LBQc2MQY0lim.svg", "images/modules/icons/ssf-management.svg"],
  ["storage/uploads/KFsFp99lsTgyXnVKJbiUi7gCRmRp2NR1umxVb19S.svg", "images/modules/icons/pathology-software.svg"],
  ["storage/uploads/lBnFUPj2tIcbTR3o0nL771yPqyvn9iy538SOfRrH.svg", "images/modules/icons/pharmacy.svg"],
  ["storage/uploads/Yn3oJlVoSPd36iYdBg85CBZADxQrdi5TjpDPepKe.svg", "images/modules/icons/inventory-management.svg"],
  ["storage/uploads/3ifn90GrhvLTmH9h79XwY4ebCxajfC8ivC1JHe3L.svg", "images/modules/icons/queue-management.svg"],

  // Module hero images (JPG)
  ["storage/uploads/B06yY9y2MQiUCBEHpIcSITBjuN4yhkH4mLGvejX0.jpg", "images/modules/patient-administration.jpg"],
  ["storage/uploads/3BiXFrnlBFMoMRwWZkoNm4XuMbUw1kNJgDkGIYdo.jpg", "images/modules/opd-management.jpg"],
  ["storage/uploads/91ujO9IGH8LC6R1nc1fwwGeEiLrNIJQMSDegvElw.jpg", "images/modules/ipd-management.jpg"],
  ["storage/uploads/bBYlK3VeJuVsh9FG2yR6gS2Y11p3dUJmWPNmE7nX.jpg", "images/modules/ot-management.jpg"],
  ["storage/uploads/qFoZIpGXbbatD2dCVlfzh7RqWhUuOx9t3Dl5pQpA.jpg", "images/modules/ssf-management.jpg"],
  ["storage/uploads/PsJBHIIIEf0rhUAtYiK14G1fZx0lB76ZKIr90GS2.jpg", "images/modules/pathology-software.jpg"],
  ["storage/uploads/toh9opS0qNh9sYaC0VLqXpjHSYnJUrfowh50Ogkh.jpg", "images/modules/pharmacy.jpg"],
  ["storage/uploads/MQfWurB0r1HXok9nRVNTJ0B4iNaxVgI7XMhyNJ6g.jpg", "images/modules/inventory-management.jpg"],
  ["storage/uploads/nlWH1aOywuLS90YcmM2ZCMZrYkB7xv9eFNtulLV0.jpg", "images/modules/queue-management.jpg"],

  // Client + testimonial logos
  ["storage/uploads/CvegKrVeoWfcXC7sMrXLVmB6Vj5ikChWIPZEln7d.png", "images/clients/mark-international-kidney-center.png"],
  ["storage/uploads/o5Zhgt2GGub5BUNAydXVUlUETvmRXeGEIvEriLYl.png", "images/clients/national-trauma-center.png"],
  ["storage/uploads/4IY4SO3BaLokN5TATWTijwqOSQvnAq880dX06swm.png", "images/clients/manipal-college-of-medical-science.png"],
  ["storage/uploads/YRlPFHdotC4yL6OpPwfpJi6W0S8G0kcPNNmvL5JG.png", "images/clients/tilganga-institute-of-ophthalmology.png"],
  ["storage/uploads/LvNtx7mQtJlbz9ycPe8pQZVoPzLBiFsuMyfRY1Pr.png", "images/clients/apf-hospital.png"],
  ["storage/uploads/fUyQ04tj66mbgHu2q9oWf7BX8O7CXvP1keYHTx6r.png", "images/clients/hope-international-college-hospital.png"],
  ["storage/uploads/RqdskDldRTpgBYg5sUUu0OkcmNuBw9QwFK6KKG7e.png", "images/clients/center-for-american-medical-specialists.png"],
  ["storage/uploads/zNwWDfrw7lORANZr3TVsvRIl4TNt9okcwnV0VyJd.png", "images/clients/anamiwa-health-wellness.png"],
  ["storage/uploads/mrp9fZCqpE7RB9QtJPcaqCtF9D7xPuwW1PdAEYem.png", "images/clients/we-care-health-center.png"],
  ["storage/uploads/WJhqEGEa3RoG8kMO0vitnHKhk5L3LDixj72dxwfm.png", "images/clients/buddhanilkantha-healthcare.png"],
  ["storage/uploads/iT0rlozWMUr6cep6wMmTncN7B6RUaU6YzntOUzC7.png", "images/clients/danphecare.png"],
  ["storage/uploads/NGs58eWiZYX8ugT3PgCYYSvIXGWDR0WuhaeYCdql.png", "images/clients/j-and-j-hospital.png"],
  ["storage/uploads/FKitStuvautdQFj0B3RhWI38ThpL4wmjDnE5oQTk.png", "images/clients/path-minds.png"],
  ["storage/uploads/dpOuibvB4foJdzuMpROb1Xaduko2KPZ8h5sof1Nz.png", "images/clients/siddhartha-nagar-city-hospital.png"],
  ["storage/uploads/UY5Nl1ge0eh2V1131Jui5X3yM7p1bcMr1bL8rxh8.png", "images/clients/united-hospital.png"],
  ["storage/uploads/s6mv48ri5hDrXDxgzU3E1lIW8qRj9TUrV69b5hQc.jpg", "images/clients/charak-hospital.jpg"],
  ["storage/uploads/rqjKdONW5AKP4sX49m4IIgKAx8zo4I6qm9pHLIdw.png", "images/clients/fishtail-hospital.png"],
  ["storage/uploads/DvtgZd0LZopNWutTMb8AYZ7AnQRKHH4ROmN7zCIw.png", "images/clients/manakamana-hospital.png"],
  ["storage/uploads/WQEEaXp58AGxNO61rv0xqypPC4KpMhnvpJb2Q01c.png", "images/clients/maya-metro-hospital.png"],
  ["storage/uploads/PSjGCpwlgqK620FI8qTz4h6vkUvexhNIq0iQUvEz.png", "images/clients/neuro-cardio-hospital.png"],
  ["storage/uploads/IHeII9hv0UFpBpwTLouWfOOnGMWDtNaFIbmnQZg1.jpg", "images/clients/manmohan-hospital.jpg"],
  ["storage/uploads/XwKrcFgg8NzD5hs58C8dz91oiCFZ0MnLJNKoqdaQ.png", "images/clients/lumbini-provincial-hospital.png"],
  ["storage/uploads/roKTGWaMI1ZvCpKyogTJV22ri3QYifaTXylgCdcC.png", "images/clients/sgm-hospital.png"],

  // Self-hosted fonts (subsets of the reference site's compiled next/font files)
  ["_next/static/media/caa3a2e1cccd8315-s.p.3b6cae6d.woff2", "fonts/geist-latin.woff2"],
  ["_next/static/media/7178b3e590c64307-s.55554cd0.woff2", "fonts/geist-latin-ext.woff2"],
  ["_next/static/media/8a480f0b521d4e75-s.ea323500.woff2", "fonts/geist-cyrillic-ext.woff2"],
  ["_next/static/media/53b9e256198e5412-s.853d50a3.woff2", "fonts/geist-vietnamese.woff2"],
  ["_next/static/media/fef07dbb0973bf53-s.518e079e.woff2", "fonts/geist-cyrillic.woff2"],
  ["_next/static/media/797e433ab948586e-s.p.29207c2f.woff2", "fonts/geist-mono-latin.woff2"],
  ["_next/static/media/bbc41e54d2fcbd21-s.fe42ddf4.woff2", "fonts/geist-mono-latin-ext.woff2"],
  ["_next/static/media/5ce348bf30bf5439-s.56c1f21e.woff2", "fonts/geist-mono-cyrillic.woff2"],
  ["_next/static/media/4fa387ec64143e14-s.3b336396.woff2", "fonts/geist-mono-cyrillic-ext.woff2"],
  ["_next/static/media/7d817b4c03b0c5f1-s.a40b9a8b.woff2", "fonts/geist-mono-vietnamese.woff2"],
  ["_next/static/media/6306c77e7c8268e4-s.e3369375.woff2", "fonts/geist-mono-box-drawing.woff2"],
  ["_next/static/media/fba5a26ea33df6a3-s.p.1bbdebe6.woff2", "fonts/plus-jakarta-sans-latin.woff2"],
  ["_next/static/media/1a099d89ee94ee96-s.f6ed4c33.woff2", "fonts/plus-jakarta-sans-latin-ext.woff2"],
  ["_next/static/media/e629b5bc06499d58-s.8e66b869.woff2", "fonts/plus-jakarta-sans-vietnamese.woff2"],
  ["_next/static/media/0b1dc8ddaa74ba49-s.8624a701.woff2", "fonts/plus-jakarta-sans-cyrillic.woff2"],
];

async function download(remote, local, retries = 4) {
  const dest = path.join(PUBLIC, local);
  if (existsSync(dest)) {
    const st = await stat(dest);
    if (st.size > 0) return { remote, local, status: "cached" };
  }
  await mkdir(path.dirname(dest), { recursive: true });
  const url = `${ORIGIN}/${remote.replace(/^\/+/, "")}`;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { redirect: "follow" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length === 0) throw new Error("empty body");
      await writeFile(dest, buf);
      return { remote, local, status: "ok", bytes: buf.length };
    } catch (err) {
      if (attempt === retries) return { remote, local, status: "failed", error: String(err) };
      await new Promise((r) => setTimeout(r, attempt * 800));
    }
  }
}

const results = [];
for (const [remote, local] of ASSETS) {
  const r = await download(remote, local);
  results.push(r);
  const mark = r.status === "ok" ? `OK ${r.bytes}B` : r.status === "cached" ? "cached" : `FAIL ${r.error}`;
  console.log(`${mark.padEnd(16)} ${local}`);
}

const failed = results.filter((r) => r.status === "failed");
console.log(`\n${results.length - failed.length}/${results.length} assets downloaded.`);
if (failed.length) {
  console.error("FAILED:\n  " + failed.map((f) => f.remote).join("\n  "));
  process.exit(1);
}
