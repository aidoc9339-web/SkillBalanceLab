"use strict";
const $ = (id) => document.getElementById(id),
  make = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
let en = !navigator.language.startsWith("ko"),
  lab = structuredClone(demo),
  chosen = lab.skills[0].name,
  scene = 0,
  baseline = null,
  report,
  previous = null,
  dirty = false;
const t = (kr, eng) => (en ? eng : kr),
  fmt = (v) =>
    v == null ? "—" : v.toLocaleString("en-US", { maximumFractionDigits: 2 }),
  pct = (v) => (v == null ? "—" : (v > 0 ? "+" : "") + fmt(v) + "%");
const metrics = () => ({
  dps: "DPS",
  first3s: t("첫 3초 피해", "First 3s"),
  damagePerMana: t("마나당 피해", "Damage / MP"),
  damage: t("총 피해", "Total damage"),
  casts: t("시전 횟수", "Casts"),
  manaWaitMs: t("마나 대기 ms", "MP wait ms"),
  dpsSD: t("DPS 표준편차", "DPS std. dev."),
});
function labels() {
  document.documentElement.lang = en ? "en" : "ko";
  const map = {
    pair: ["2스킬 조합 탐색", "Find pairs"],
    heading: ["전투 실험실", "Combat lab"],
    lang: ["EN", "한국어"],
    open: ["열기", "Open"],
    save: ["설정 저장", "Save lab"],
    reset: ["예제", "Demo"],
    config: ["실험 조건", "Conditions"],
    ranking: ["스킬 비교", "Performance"],
    tune: ["수치 조정", "Tuning"],
    new: ["+ 스킬", "+ Skill"],
    apply: ["변경 적용", "Apply changes"],
    undo: ["되돌리기", "Undo"],
    report: ["보고서 JSON ↓", "Report JSON ↓"],
    raw: ["전체 설정 · 조합 편집", "Edit JSON & rotations"],
    events: ["시전 기록", "Cast log"],
    cancel: ["취소", "Cancel"],
    confirm: ["적용", "Apply"],
  };
  for (const [k, v] of Object.entries(map)) $(k).textContent = t(...v);
  const key = $("metric").value || "dps";
  $("metric").replaceChildren(
    ...Object.entries(metrics()).map(([id, label]) => new Option(label, id)),
  );
  $("metric").value = key;
}
function commit(next, select = chosen, reset = false) {
  validate(next);
  previous = { lab, chosen, scene, baseline };
  lab = next;
  chosen = select;
  dirty = false;
  if (reset) {
    scene = 0;
    baseline = null;
    chosen = lab.skills[0].name;
  }
  $("message").textContent = "";
  render();
}
function fields(parent, obj) {
  const translations = {
    name: ["이름", "Name"],
    damage: ["타격당 피해", "Damage / hit"],
    cooldownMs: ["쿨다운 ms", "Cooldown ms"],
    lockMs: ["행동 잠금 ms", "Action lock ms"],
    mana: ["마나", "MP"],
    targets: ["대상 수", "Targets"],
    hits: ["타격 횟수", "Hits"],
    intervalMs: ["타격 간격 ms", "Hit interval ms"],
    delayMs: ["첫 타격 ms", "First hit ms"],
    critPct: ["치명타 확률 %", "Crit chance %"],
    critMult: ["치명타 배율", "Crit multiplier"],
    growthPct: ["단계별 증가 %", "Growth / rank %"],
    ampPct: ["후속 피해 증가 %", "Buff %"],
    ampMs: ["버프 지속 ms", "Buff ms"],
    priority: [
      "우선순위 · 한 줄에 스킬 한 개",
      "Priority · one skill per line",
    ],
    durationMs: ["전투 시간 ms", "Duration ms"],
    regen: ["초당 마나 회복", "MP / second"],
    reductionPct: ["피해 감소 %", "Mitigation %"],
    rank: ["강화 단계", "Rank"],
    thresholdPct: ["검토 기준 %", "Review threshold %"],
  };
  parent.replaceChildren();
  const controls = Object.entries(obj).map(([key, value]) => {
    const label = make(
      "label",
      t(...translations[key]),
      typeof value === "number" ? "" : "wide",
    );
    const input = make(Array.isArray(value) ? "textarea" : "input");
    if (typeof value === "number") {
      input.type = "number";
      input.step = "any";
    }
    input.value = Array.isArray(value) ? value.join("\n") : value;
    if (parent === $("fields"))
      input.oninput = () => {
        dirty = true;
      };
    label.append(input);
    parent.append(label);
    return () => [
      key,
      Array.isArray(value)
        ? input.value
            .split("\n")
            .map((x) => x.trim())
            .filter(Boolean)
        : typeof value === "number"
          ? input.valueAsNumber
          : input.value.trim(),
    ];
  });
  return () => Object.fromEntries(controls.map((get) => get()));
}
function discard() {
  return (
    !dirty ||
    confirm(t("적용하지 않은 변경을 버릴까요?", "Discard unapplied edits?"))
  );
}
function edit() {
  dirty = false;
  const list = [...lab.skills, ...lab.rotations],
    obj = list.find((a) => a.name === chosen);
  $("pick").replaceChildren(
    ...list.map((s) => new Option((s.priority ? "◆ " : "") + s.name, s.name)),
  );
  $("pick").value = chosen;
  const read = fields($("fields"), obj);
  $("apply").onclick = () => {
    try {
      const next = structuredClone(lab),
        entry = read();
      const group = entry.priority ? next.rotations : next.skills;
      group[group.findIndex((s) => s.name === chosen)] = entry;
      if (!entry.priority)
        for (const r of next.rotations)
          r.priority = r.priority.map((n) => (n === chosen ? entry.name : n));
      commit(next, entry.name);
    } catch (e) {
      $("message").textContent = e.message;
    }
  };
  $("help").textContent = obj.priority
    ? t(
        "시전 가능한 첫 스킬을 선택합니다. 전체 설정에서 조합을 추가할 수 있습니다.",
        "Casts the first available skill. Add rotations via Edit JSON.",
      )
    : t(
        "피해는 1회 타격 기준입니다. 버프는 이후 시전부터 적용하고 가장 강한 효과 하나만 사용합니다. 마나와 잠금 시간을 함께 조절하세요.",
        "Damage is per hit. Only the strongest active buff applies to subsequent casts. Check both MP and action lock.",
      );
}
function render() {
  labels();
  report = analyze(lab, chosen);
  const sc = lab.scenarios[scene],
    data = report.scenarios[scene],
    current = data.rows.find((r) => r.name === chosen);
  $("tabs").replaceChildren(
    ...lab.scenarios.map((s, i) => {
      const b = make("button", s.name, i === scene ? "on" : "");
      b.onclick = () => {
        if (discard()) {
          scene = i;
          render();
        }
      };
      return b;
    }),
  );
  $("scene").replaceChildren(
    ...[
      fmt(sc.durationMs / 1000) + " s",
      sc.targets + t(" 대상", " targets"),
      sc.mana + " MP · +" + sc.regen + "/s",
      t("피해 감소 ", "Mitigation ") + sc.reductionPct + "%",
      t("강화 +", "Rank ") + lab.rank,
    ].map((v) => make("span", v)),
  );
  const best = data.rows.find((r) => r.type === "solo"),
    combo = data.rows.find((r) => r.type === "rotation");
  $("summary").replaceChildren(
    ...[
      [t("단일 스킬 최고 DPS", "Best solo DPS"), best.dps, best.name],
      [
        t("단일 스킬 중앙값", "Solo median"),
        data.median,
        lab.skills.length + t("개 스킬", " skills"),
      ],
      [t("조합 최고 DPS", "Best rotation DPS"), combo?.dps, combo?.name ?? "—"],
    ].map(([label, num, name]) => {
      const box = make("div");
      box.append(make("span", label), make("b", fmt(num)), make("span", name));
      return box;
    }),
  );
  $("pin").textContent = baseline
    ? t("기준 해제", "Unpin")
    : t("현재값 고정", "Pin baseline");
  const key = $("metric").value;
  $("metric").dataset.last = key;
  const rows = [...data.rows].sort((a, b) => (b[key] ?? -1) - (a[key] ?? -1)),
    max = rows[0][key] || 1;
  const base = baseline?.scenarios[scene].rows;
  $("rows").replaceChildren(
    ...rows.map((r) => {
      const b = make(
        "button",
        undefined,
        "row " +
          (r.type === "rotation" ? "mix " : "") +
          (r.name === chosen ? "selected" : ""),
      );
      const bar = make("div", undefined, "bar"),
        fill = make("div");
      fill.style.width = ((r[key] || 0) / max) * 100 + "%";
      bar.append(fill);
      const old = base?.find((x) => x.name === r.name)?.[key];
      const value = base
        ? old && r[key] != null
          ? pct((r[key] / old - 1) * 100)
          : "—"
        : r.flags.join(" · ");
      b.append(
        make("span", r.name),
        bar,
        make("b", fmt(r[key])),
        make("small", value),
      );
      b.title = r.name + " " + value;
      b.onclick = () => {
        if (discard()) {
          chosen = r.name;
          render();
        }
      };
      return b;
    }),
  );
  $("legend").textContent =
    t("파랑 단일 스킬 · 연두 조합 · ", "Blue solo · Green rotation · ") +
    (base
      ? t("우측은 고정값 대비 변화율", "Right column vs pinned value")
      : t("단일 DPS 중앙값 대비 ±", "Solo DPS vs median ±") +
        lab.thresholdPct +
        "%");
  $("insight").textContent = chosen + " · " + fmt(current.dps) + " DPS";
  const flags = {
    HIGH: t("중앙값 상회", "High DPS"),
    LOW: t("중앙값 하회", "Low DPS"),
    AMP: t("버프 기여 확인", "Review buff gain"),
    MANA: t("마나 대기 25% 이상", "MP wait ≥25%"),
    NO_CAST: t("시전 불가", "No cast"),
    NO_HIT: t("타격 없음", "No hit"),
  };
  const notes = [
    current.flags.map((f) => flags[f]).join(" · "),
    t("시전 ", "Casts ") +
      current.casts +
      t("회  /  타격 ", "  /  Hits ") +
      current.hits +
      t("회  /  마나 대기 ", "  /  MP wait ") +
      fmt(current.manaWaitMs / 1000) +
      " s",
    t("첫 3초 피해 ", "First 3s ") +
      fmt(current.first3s) +
      "  /  DPS σ " +
      fmt(current.dpsSD) +
      t("  /  버프 기여 ", "  /  Buff gain ") +
      pct(current.ampGainPct),
  ];
  if (
    current.type === "solo" &&
    current.dps > 0 &&
    data.median &&
    current.flags.some((f) => f === "HIGH" || f === "LOW")
  ) {
    const s = lab.skills.find((s) => s.name === chosen);
    notes.push(
      t(
        "현재 조건에서 중앙값에 맞춘 가상 타격당 피해 ",
        "What-if damage per hit at median DPS ",
      ) +
        fmt((s.damage * data.median) / current.dps) +
        t(" · 다른 전투 조건도 비교하세요.", " · Check other scenarios too."),
    );
  }
  $("findings").replaceChildren(
    ...notes.filter(Boolean).map((v) => make("div", v)),
  );
  const table = make("table"),
    row = (values, tag) => {
      const tr = make("tr");
      tr.append(...values.map((v) => make(tag, v)));
      table.append(tr);
    };
  row(
    ["ms", t("스킬", "Skill"), "MP", "+%", "Hits", t("피해", "Damage")],
    "th",
  );
  current.events
    .slice(0, 200)
    .forEach((e) =>
      row(
        [e.ms, e.skill, fmt(e.manaAfter), e.bonusPct, e.hits, fmt(e.damage)],
        "td",
      ),
    );
  $("log").replaceChildren(table);
  if (current.events.length > 200)
    $("log").append(t("처음 200회 표시", "First 200 shown"));
  $("undo").disabled = !previous;
  edit();
}
function modal(title, init, apply) {
  if (!discard()) return;
  $("confirm").hidden = false;
  $("dialogTitle").textContent = title;
  $("error").textContent = "";
  $("modal").replaceChildren();
  const read = init($("modal"));
  $("form").onsubmit = (e) => {
    e.preventDefault();
    try {
      apply(read());
      $("dialog").close();
    } catch (err) {
      $("error").textContent = err.message;
    }
  };
  $("dialog").showModal();
}
function download(name, data) {
  if (dirty) {
    $("message").textContent = t(
      "먼저 변경 적용을 누르세요.",
      "Apply your edits first.",
    );
    return;
  }
  const a = make("a");
  a.href = URL.createObjectURL(
    new Blob([
      typeof data === "string"
        ? "\ufeff" + data
        : JSON.stringify(data, null, 2),
    ]),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$("config").onclick = () =>
  modal(
    $("config").textContent,
    (p) => {
      p.className = "formgrid";
      return fields(p, {
        rank: lab.rank,
        thresholdPct: lab.thresholdPct,
        ...lab.scenarios[scene],
      });
    },
    ({ rank, thresholdPct, ...s }) => {
      const n = structuredClone(lab);
      n.rank = rank;
      n.thresholdPct = thresholdPct;
      n.scenarios[scene] = s;
      const changed = Object.keys(s).some(
        (k) => s[k] !== lab.scenarios[scene][k],
      );
      commit(n);
      if (changed) {
        baseline = null;
        render();
      }
    },
  );
$("new").onclick = () =>
  modal(
    $("new").textContent,
    (p) => {
      p.className = "formgrid";
      return fields(p, { ...lab.skills[0], name: "" });
    },
    (s) => commit({ ...lab, skills: [...lab.skills, s] }, s.name),
  );
$("raw").onclick = () =>
  modal(
    $("raw").textContent,
    (p) => {
      const a = make("textarea");
      a.rows = 21;
      a.value = JSON.stringify(lab, null, 2);
      p.className = "";
      p.append(a);
      return () => JSON.parse(a.value);
    },
    (s) => commit(s, null, true),
  );
$("reset").onclick = () => {
  if (discard()) commit(structuredClone(demo), null, true);
};
$("undo").onclick = () => {
  if (previous && discard()) {
    ({ lab, chosen, scene, baseline } = previous);
    previous = null;
    $("message").textContent = "";
    render();
  }
};
$("cancel").onclick = () => $("dialog").close();
$("save").onclick = () => download("lab.json", lab);
$("report").onclick = () => download("balance-report.json", report);
$("csv").onclick = () => download("balance.csv", csv(report));
$("open").onclick = () => {
  if (discard()) $("file").click();
};
$("file").onchange = async (e) => {
  try {
    if (e.target.files[0])
      commit(
        JSON.parse((await e.target.files[0].text()).replace(/^\uFEFF/, "")),
        null,
        true,
      );
  } catch (err) {
    $("message").textContent = err.message;
  }
  e.target.value = "";
};
$("events").onclick = () => ($("log").hidden = !$("log").hidden);
$("lang").onclick = () => {
  if (discard()) {
    en = !en;
    render();
  }
};
$("pick").onchange = (e) => {
  if (discard()) {
    chosen = e.target.value;
    render();
  } else e.target.value = chosen;
};
$("metric").onchange = () => {
  if (discard()) render();
  else $("metric").value = $("metric").dataset.last;
};
$("pin").onclick = () => {
  if (discard()) {
    baseline = baseline ? null : report;
    render();
  }
};
render();

$("pair").onclick = () => {
  try {
    const list = pairs(lab, lab.scenarios[scene].name);
    modal(
      $("pair").textContent,
      (parent) => {
        parent.className = "";
        const info = make(
          "p",
          t(
            "DPS 순 · 두 스킬 중 강한 쪽 대비 증가율 · 선택 후 적용하면 조합이 추가됩니다.",
            "Sorted by DPS · change vs stronger solo · Apply to add the selected rotation.",
          ),
        );
        parent.append(info);
        if (!list.length) {
          info.textContent = t(
            "두 스킬 모두 시전한 조합이 없습니다.",
            "No pair cast both skills.",
          );
          $("confirm").hidden = true;
          return () => null;
        }
        for (const [i, r] of list.entries()) {
          const line = make(
            "label",
            r.priority.join(" → ") +
              "   /   " +
              fmt(r.dps) +
              " DPS   /   " +
              pct(r.vsBestSoloPct),
            "choice",
          );
          const input = make("input");
          input.type = "radio";
          input.name = "pair";
          input.value = i;
          input.checked = i === 0;
          line.prepend(input);
          parent.append(line);
        }
        return () => list[Number(parent.querySelector(":checked").value)];
      },
      (r) => {
        const n = structuredClone(lab);
        let i = 1;
        while (
          [...n.skills, ...n.rotations].some((a) => a.name === "Pair " + i)
        )
          i++;
        const name = "Pair " + i;
        n.rotations.push({ name, priority: r.priority });
        commit(n, name);
      },
    );
  } catch (e) {
    $("message").textContent = e.message;
  }
};
