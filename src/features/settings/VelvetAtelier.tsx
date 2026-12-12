import { useRef } from "react";
import { isIos } from "../../shared/api/api";
import { triggerHaptic, type HapticKind } from "../../shared/lib/haptics";
import {
  animateJellyPop,
  updateVelvet,
  useVelvet,
  VELVET_MATERIALS,
  VELVET_SPRINGS,
  type VelvetAtmos,
  type VelvetMaterial,
  type VelvetSpring,
} from "../../shared/lib/velvet";
import { Button, SegmentedControl } from "../../shared/ui/ios/controls";

interface PaletteItem {
  id: VelvetAtmos;
  label: string;
}

const PALETTE_GROUPS: readonly { title: string; items: readonly PaletteItem[] }[] = [
  {
    title: "静谧极简 · 低饱和中性过渡",
    items: [
      { id: "cashmere", label: "羊绒" },
      { id: "sage", label: "鼠尾草" },
      { id: "terracotta", label: "陶土" },
      { id: "linen", label: "原麻" },
    ],
  },
  {
    title: "深邃质感 · 哑光与微光",
    items: [
      { id: "abyss", label: "深海金" },
      { id: "gunmetal", label: "枪灰银" },
      { id: "indigo", label: "靛青" },
      { id: "espresso", label: "胡桃" },
    ],
  },
  {
    title: "自然松弛 · 柔和莫兰迪",
    items: [
      { id: "moss", label: "苔痕" },
      { id: "apricot", label: "柔杏" },
      { id: "morandi", label: "雾蓝" },
      { id: "fig", label: "灰紫" },
    ],
  },
];

const MATERIAL_LABELS: Record<VelvetMaterial, string> = {
  satin: "缎面",
  glass: "磨砂",
  oled: "纯黑",
};

const SPRING_LABELS: Record<VelvetSpring, string> = {
  off: "关",
  calm: "克制",
  jelly: "果冻",
  hyper: "超弹",
};

const HAPTIC_SAMPLES: readonly { kind: HapticKind; label: string }[] = [
  { kind: "tap", label: "轻触" },
  { kind: "tick", label: "清脆" },
  { kind: "medium", label: "确认" },
  { kind: "heavy", label: "重击" },
];

/** Velvet Atelier: 12 restrained editorial palettes, 70:25:5 ratio bar, spring physics & haptic studio. */
export default function VelvetAtelier() {
  const stageRef = useRef<HTMLDivElement>(null);
  const velvet = useVelvet();

  if (!isIos) return null;

  const bounce = () => {
    animateJellyPop(stageRef.current, true);
  };

  return (
    <section className="velvet-atelier" aria-label="Velvet 色彩与弹性工坊">
      <div ref={stageRef} className="velvet-stage">
        <div className="velvet-stage-top">
          <span className="velvet-eyebrow">VELVET 12 · 70 : 25 : 5</span>
          <Button
            type="button"
            data-haptic="medium"
            className="velvet-spring-btn"
            onClick={() => {
              triggerHaptic("medium");
              bounce();
            }}
          >
            弹一下
          </Button>
        </div>
        <strong className="velvet-stage-title">十二色高级灰工坊</strong>
        <p className="velvet-stage-sub">低饱和过渡 · 70% 底色 / 25% 结构 / 5% 点缀</p>

        <div className="velvet-ratio-bar" aria-hidden="true">
          <span className="velvet-ratio-70" />
          <span className="velvet-ratio-25" />
          <span className="velvet-ratio-5" />
        </div>

        {PALETTE_GROUPS.map((group) => (
          <div key={group.title} className="velvet-group">
            <div className="velvet-group-label">{group.title}</div>
            <div className="velvet-grid" role="group" aria-label={group.title}>
              {group.items.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  data-v-swatch={item.id}
                  data-haptic="tick"
                  aria-pressed={velvet.atmos === item.id}
                  className="velvet-chip"
                  onClick={() => {
                    updateVelvet({ atmos: item.id });
                    triggerHaptic("tick");
                    bounce();
                  }}
                >
                  <span className="velvet-chip-dot" aria-hidden="true" />
                  <span>{item.label}</span>
                </Button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="velvet-controls">
        <div className="velvet-row">
          <span className="velvet-row-label">表面材质</span>
          <SegmentedControl
            aria-label="表面材质"
            activeIndex={VELVET_MATERIALS.indexOf(velvet.material)}
          >
            {VELVET_MATERIALS.map((material) => (
              <Button
                key={material}
                type="button"
                data-haptic="tick"
                aria-pressed={velvet.material === material}
                onClick={() => {
                  updateVelvet({ material });
                  triggerHaptic("tick");
                }}
              >
                {MATERIAL_LABELS[material]}
              </Button>
            ))}
          </SegmentedControl>
        </div>

        <div className="velvet-row">
          <span className="velvet-row-label">果冻弹性</span>
          <SegmentedControl
            aria-label="果冻弹性"
            activeIndex={VELVET_SPRINGS.indexOf(velvet.spring)}
          >
            {VELVET_SPRINGS.map((spring) => (
              <Button
                key={spring}
                type="button"
                data-haptic="tick"
                aria-pressed={velvet.spring === spring}
                onClick={() => {
                  updateVelvet({ spring });
                  triggerHaptic(spring === "hyper" ? "medium" : "tick");
                  if (spring !== "off") bounce();
                }}
              >
                {SPRING_LABELS[spring]}
              </Button>
            ))}
          </SegmentedControl>
        </div>

        <div className="velvet-haptic-strip" role="group" aria-label="触感试震">
          {HAPTIC_SAMPLES.map((sample) => (
            <Button
              key={sample.kind}
              type="button"
              data-no-haptic="true"
              className="velvet-haptic-chip pressable"
              onClick={() => {
                triggerHaptic(sample.kind);
                animateJellyPop(stageRef.current, sample.kind === "heavy");
              }}
            >
              {sample.label}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}
