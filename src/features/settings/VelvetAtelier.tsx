import { useRef } from "react";
import { isIos } from "../../shared/api/api";
import { triggerHaptic, type HapticKind } from "../../shared/lib/haptics";
import {
  animateJellyPop,
  updateVelvet,
  useVelvet,
  VELVET_ATMOS,
  VELVET_MATERIALS,
  VELVET_SPRINGS,
  type VelvetAtmos,
  type VelvetMaterial,
  type VelvetSpring,
} from "../../shared/lib/velvet";
import { Button, SegmentedControl } from "../../shared/ui/ios/controls";

const ATMOS_LABELS: Record<VelvetAtmos, string> = {
  obsidian: "曜石",
  celadon: "青瓷",
  bordeaux: "勃艮第",
  titanium: "钛金",
};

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

/** Velvet Atelier: live appearance, material, spring-physics & haptic studio for iOS. */
export default function VelvetAtelier() {
  const stageRef = useRef<HTMLDivElement>(null);
  const velvet = useVelvet();

  if (!isIos) return null;

  const bounce = () => {
    animateJellyPop(stageRef.current, true);
  };

  return (
    <section className="velvet-atelier" aria-label="Velvet 视觉工坊">
      <div ref={stageRef} className="velvet-stage">
        <div className="velvet-stage-top">
          <span className="velvet-eyebrow">VELVET ATELIER · 3.8.2</span>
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
        <strong className="velvet-stage-title">质感与弹性工坊</strong>
        <p className="velvet-stage-sub">实时预览配色、材质、果冻阻尼与原生 Taptic 触感</p>
        <div className="velvet-swatches" role="group" aria-label="氛围配色">
          {VELVET_ATMOS.map((atmos) => (
            <Button
              key={atmos}
              type="button"
              data-v-swatch={atmos}
              data-haptic="tick"
              aria-pressed={velvet.atmos === atmos}
              className="velvet-swatch"
              onClick={() => {
                updateVelvet({ atmos });
                triggerHaptic("tick");
                bounce();
              }}
            >
              <span className="velvet-swatch-dot" aria-hidden="true" />
              <span>{ATMOS_LABELS[atmos]}</span>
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
