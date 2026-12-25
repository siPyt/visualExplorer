// The book and simulator use the same order and completion rules. Browser tests compare
// these IDs, counts and answer keys to the running workshops, clinics and Forge drills.
const StudyProgress = (() => {
  "use strict";
  const chapters = [
    { // Chapter 0
      quiz: [0, 1],
      labs: {
        ws0a: {"0a1":3,"0a2":3,"0a3":2,"0a4":3},
        ws0b: {"0b1":3,"0b2":3,"0b3":3,"0b4":2},
        ws0c: {"0c1":3,"0c2":3,"0c3":3,"0c4":3},
      },
      drills: ["d1","d21","b1","b3","b5","b7","b14","b23","x2","x3","x19","x37"],
    },
    { // Chapter 1
      quiz: [1, 2],
      labs: {
        ws1: {"1a1":3,"1a2":3,"1a3":3,"1a4":3},
        ws1b: {"1b1":3,"1b2":3,"1b3":3,"1b4":2},
        ws1c: {"1c1":3,"1c2":3,"1c3":3,"1c4":3},
      },
      drills: ["d22","b24","x6","x20"],
    },
    { // Chapter 2
      quiz: [1, 2],
      labs: {
        ws2: {"2a1":3,"2a2":3,"2a3":3,"2a4":3},
        ws2b: {"2b1":2,"2b2":3,"2b3":3,"2b4":3},
        ws2c: {"2c1":3,"2c2":3,"2c3":3,"2c4":3},
      },
      drills: ["d3","d23","d41","b4","b25","x21"],
    },
    { // Chapter 3
      quiz: [1, 1],
      labs: {
        ws3: {"3a":2,"3b":3,"3c":2,"3d":2,"3e":2},
        ws3b: {"3b1":3,"3b2":2,"3b3":2,"3b4":2,"3b5":3},
        ws3c: {"3c1":3,"3c2":3,"3c3":3,"3c4":3},
      },
      drills: ["d4","d13","d24","b2","b6","b8","b15","b26","x4","x9","x10","x22"],
    },
    { // Chapter 4
      quiz: [2, 1],
      labs: {
        ws4: {"4a1":3,"4a2":2,"4a3":3,"4a4":3},
        ws4b: {"4b1":2,"4b2":3,"4b3":2,"4b4":3},
        ws4c: {"4c1":3,"4c2":3,"4c3":3,"4c4":3},
      },
      drills: ["d2","d14","d25","d40","b16","b27","b41","x1","x12","x23","x38"],
    },
    { // Chapter 5
      quiz: [1, 1],
      labs: {
        ws5: {"5a1":2,"5a2":2,"5a3":3,"5a4":2},
        ws5b: {"5b1":2,"5b2":2,"5b3":2,"5b4":3},
        ws5c: {"5c1":2,"5c2":2,"5c3":3,"5c4":3},
      },
      drills: ["d15","d26","d39","b17","b28","b42","x13","x24","x39"],
    },
    { // Chapter 6
      quiz: [1, 1],
      labs: {
        ws6: {"6a1":2,"6a2":2,"6a3":3,"6a4":3},
        ws6b: {"6b1":2,"6b2":3,"6b3":3,"6b4":3},
        ws6c: {"6c1":3,"6c2":3,"6c3":3,"6c4":3},
      },
      drills: ["d9","d16","d27","b18","b29","x14","x25"],
    },
    { // Chapter 7
      quiz: [1, 1],
      labs: {
        ws7: {"7a":2,"7b":2,"7c":2,"7d":2,"7e":2},
        ws7b: {"7b1":3,"7b2":3,"7b3":3,"7b4":2},
        ws8: {"8a":2,"8b":2,"8c":2,"8d":2,"8e":2},
      },
      drills: ["d5","d17","d28","b19","b30","x7","x15","x26"],
    },
    { // Chapter 8
      quiz: [1, 1],
      labs: {
        ws9: {"9a1":3,"9a2":3,"9a3":2,"9a4":2},
        ws9b: {"9b1":3,"9b2":3,"9b3":3,"9b4":3},
        ws9c: {"9c1":2,"9c2":2,"9c3":2,"9c4":2},
      },
      drills: ["d11","d12","d18","d29","b13","b20","b31","x11","x16","x27"],
    },
    { // Chapter 9
      quiz: [1, 1],
      labs: {
        ws10: {"10a1":2,"10a2":2,"10a3":3,"10a4":2},
        ws10b: {"10b1":2,"10b2":2,"10b3":3,"10b4":3},
        ws10c: {"10c1":3,"10c2":3,"10c3":3,"10c4":3},
      },
      drills: ["d19","d30","b21","b32","x17","x28"],
    },
    { // Chapter 10
      quiz: [1, 1],
      labs: {
        ws11: {"11a1":3,"11a2":3,"11a3":3,"11a4":2},
        ws11b: {"11b1":2,"11b2":2,"11b3":3,"11b4":2},
        ws11c: {"11c1":2,"11c2":2,"11c3":2,"11c4":2},
      },
      drills: ["d20","d31","b22","b33","x18","x29"],
    },
    { // Chapter 11
      quiz: [1, 1],
      labs: {
        ws12: {"12a1":3,"12a2":3,"12a3":3,"12a4":3,"12a5":3},
        ws12b: {"12b1":3,"12b2":3,"12b3":3,"12b4":3},
        ws13: {"13c1":3,"13c2":3,"13c3":3,"13c4":3},
      },
      drills: ["d6","d7","d8","d10","d32","d42","b9","b10","b11","b12","b34","b43","x5","x8","x30"],
    },
    { // Chapter 12
      quiz: [1, 1],
      labs: {
        ws14: {"14a1":3,"14a2":3,"14a3":3,"14a4":3},
        ws14b: {"14b1":3,"14b2":3,"14b3":3,"14b4":3},
        ws14c: {"14c1":3,"14c2":3,"14c3":3,"14c4":3},
      },
      drills: ["d33","b35","b44","x31","x40"],
    },
    { // Chapter 13
      quiz: [1, 1],
      labs: {
        ws15: {"15a1":3,"15a2":3,"15a3":3,"15a4":3},
        ws15b: {"15b1":3,"15b2":3,"15b3":3,"15b4":3},
        ws15c: {"15c1":3,"15c2":3,"15c3":3,"15c4":3},
      },
      drills: ["d34","d37","d43","b36","x32"],
    },
    { // Chapter 14
      quiz: [1, 1],
      labs: {
        ws16: {"16a1":3,"16a2":3,"16a3":3,"16a4":3},
        ws16b: {"16b1":3,"16b2":3,"16b3":3,"16b4":3},
        ws16c: {"16c1":3,"16c2":3,"16c3":3,"16c4":3},
      },
      drills: ["d35","d44","b37","b40","x33","x35"],
    },
    { // Chapter 15
      quiz: [1, 0],
      labs: {
        ws17: {"17a1":3,"17a2":3,"17a3":3,"17a4":3},
        ws17b: {"17b1":3,"17b2":3,"17b3":3,"17b4":3},
        ws17c: {"17c1":3,"17c2":3,"17c3":3,"17c4":3},
      },
      drills: ["d36","d38","b38","b39","b45","x34","x36","x41"],
    },
  ];

  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch {
      return {};
    }
  }

  function labList(ch) {
    return Object.entries(chapters[ch].labs).flatMap(([ws, counts]) =>
      Object.entries(counts).map(([id, count]) => ({
        id, ws, count, href: `index.html?ws=${ws}&lab=${id}`,
      })),
    );
  }

  function summarize(ch, saved) {
    const { quiz, drills } = chapters[ch];
    const read = saved.book[ch] === true;
    const correct = quiz.filter((key, i) => saved.clinic[ch + ":" + i] === key).length;
    const labs = labList(ch);
    let hits = 0;
    let total = 0;
    let firstOpen;
    for (const lab of labs) {
      total += lab.count;
      for (let i = 0; i < lab.count; i++) {
        if (saved.checks[`${lab.ws}:${lab.id}:${i}`] === true) hits++;
        else firstOpen ??= lab;
      }
    }

    const solved = drills.filter(id => saved.forge[id] === true).length;
    const lab = firstOpen || labs[0];
    const exam = saved.exams[ch] === true;
    const clinicHref = "index.html?dd=" + ch + "&view=clinic";
    const forgeHref = "ex.html?ch=" + ch;
    const examHref = "index.html?exam=" + ch;
    const steps = [
      [read, "Read chapter " + ch, "DeltaV_Study_Guide.html#ch" + ch],
      [correct === quiz.length, "Practice chapter " + ch + " clinic", clinicHref],
      [!firstOpen, "Open next lab in chapter " + ch + " · " + hits + "/" + total, lab.href],
      [solved === drills.length, "Finish chapter " + ch + " drills", forgeHref],
      [exam, "Open chapter " + ch + " exam", examHref],
    ];
    const next = steps.find(([done]) => !done);
    const guide = read && correct === quiz.length;
    return {
      ch, read, correct, guide, hits, total, lab, solved, drillCount: drills.length,
      clinicHref, forgeHref, examHref, exam,
      pillars: [guide, !firstOpen, solved === drills.length, exam].filter(Boolean).length,
      next: next && { label: next[1], href: next[2] },
    };
  }

  function snapshot() {
    const saved = {
      book: read("dv_sg_read_v77"),
      clinic: read("ve_dd_clinic_v73"),
      checks: read("dv_ve_ws_checks_v65"),
      forge: read("deltav_expression_forge_v1").solved || {},
      exams: read("dv_ve_exam_cleared_v75"),
    };
    return chapters.map((_, ch) => summarize(ch, saved));
  }

  return { snapshot, labList, read };
})();
