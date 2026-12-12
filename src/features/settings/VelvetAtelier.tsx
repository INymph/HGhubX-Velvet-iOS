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

const PALETTES: readonly { id: VelvetAtmos; label: string }[] = [
  { id: "sky", label: "晴空海盐" },
  { id: "citrus", label: "青柠气泡" },
  { id: "peach", label: "蜜桃苏打" },
  { id: "berry", label: "莓果汽水" },
  { id: "violet", label: "葡萄星云" },
  { id: "cobalt", label: "蔚蓝跃动" },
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

/** Velvet Pop Atelier: 6 fresh youthful palettes, material, jelly spring physics & haptic studio. */
export default function VelvetAtelier() {
  const stageRef = useRef<HTMLDivElement>(null);
  const velvet = useVelvet();

  if (!isIos) return null;

  const bounce = () => {
    animateJellyPop(stageRef.current, true);
  };

  return (
    <section className="velvet-atelier" aria-label="Velvet Pop 鲜活主题工坊">
      <div ref={stageRef} className="velvet-stage">
        <div className="velvet-stage-top">
          <span className="velvet-eyebrow">VELVET POP · 6</span>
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
        <strong className="velvet-stage-title">鲜活配色与弹性工坊</strong>
        <p className="velvet-stage-sub">6 款清爽元气色 · 果冻物理回弹 · 原生 Taptic 触感</p>

        <div className="velvet-grid" role="group" aria-label="鲜活配色">
          {PALETTES.map((item) => (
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
