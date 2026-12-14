import { Icon } from "@/components/icons/Icon";

export type AreaMode = "region" | "fullscreen";
export type CaptureActionType = "screenshot" | "video";

interface CaptureToolbarProps {
  areaMode: AreaMode;
  captureType: CaptureActionType;
  canCapture: boolean;
  busy: boolean;
  onAreaModeChange: (mode: AreaMode) => void;
  onCaptureTypeChange: (type: CaptureActionType) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export function CaptureToolbar({
  areaMode,
  captureType,
  canCapture,
  busy,
  onAreaModeChange,
  onCaptureTypeChange,
  onConfirm,
  onCancel,
}: CaptureToolbarProps) {
  return (
    <div
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      className="flex items-center gap-1.5 rounded-[12px] border border-white/15 bg-[#16181F]/92 p-1.5 text-white shadow-[0_12px_36px_rgba(0,0,0,0.45)] backdrop-blur-md"
    >
      <div className="flex items-center rounded-[8px] bg-white/8 p-0.5">
        <button
          type="button"
          onClick={() => onAreaModeChange("region")}
          className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-medium transition ${
            areaMode === "region"
              ? "bg-white text-[#111318] shadow-xs"
              : "text-white/75 hover:text-white"
          }`}
        >
          <Icon name="frame" size={14} />
          Region
        </button>
        <button
          type="button"
          onClick={() => onAreaModeChange("fullscreen")}
          className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-medium transition ${
            areaMode === "fullscreen"
              ? "bg-white text-[#111318] shadow-xs"
              : "text-white/75 hover:text-white"
          }`}
        >
          <Icon name="fullscreen" size={14} />
          Fullscreen
        </button>
      </div>

      <div className="h-5 w-px bg-white/12" />

      <div className="flex items-center rounded-[8px] bg-white/8 p-0.5">
        <button
          type="button"
          onClick={() => onCaptureTypeChange("screenshot")}
          className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-medium transition ${
            captureType === "screenshot"
              ? "bg-white text-[#111318] shadow-xs"
              : "text-white/75 hover:text-white"
          }`}
        >
          <Icon name="camera" size={14} />
          Screenshot
        </button>
        <button
          type="button"
          onClick={() => onCaptureTypeChange("video")}
          className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-medium transition ${
            captureType === "video"
              ? "bg-white text-[#111318] shadow-xs"
              : "text-white/75 hover:text-white"
          }`}
        >
          <Icon name="record" size={14} />
          Video
        </button>
      </div>

      <div className="h-5 w-px bg-white/12" />

      <button
        type="button"
        disabled={!canCapture || busy}
        onClick={onConfirm}
        className={`inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3.5 text-[12.5px] font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-45 ${
          captureType === "video"
            ? "bg-[#E11D48] hover:bg-[#BE123C]"
            : "bg-[#5865F2] hover:bg-[#4752C4]"
        }`}
      >
        <Icon
          name={captureType === "video" ? "record" : "camera"}
          size={14}
        />
        {busy
          ? "Saving…"
          : captureType === "video"
            ? "Record"
            : "Capture"}
      </button>

      <button
        type="button"
        onClick={onCancel}
        title="Cancel (Esc)"
        aria-label="Cancel capture"
        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-white/70 transition hover:bg-white/10 hover:text-white"
      >
        <Icon name="close" size={15} />
      </button>
    </div>
  );
}
