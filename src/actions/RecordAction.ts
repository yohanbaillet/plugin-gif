import { CommandAction, PluginSDK } from '@logitech/plugin-sdk';
import { ScreenRecorder } from '../recorder/ScreenRecorder';

/**
 * RecordAction — appears as a pressable button on the Logitech device.
 *
 * First press  → Starts screen recording
 * Second press → Stops recording, encodes the GIF, saves it to disk,
 *                copies it to clipboard, and opens the output folder
 */
export class RecordAction extends CommandAction {
  private readonly recorder: ScreenRecorder;
  private readonly sdk: PluginSDK;

  constructor(sdk: PluginSDK) {
    super();
    this.sdk = sdk;
    this.recorder = new ScreenRecorder();
  }

  // ─── Action Metadata (shown in Options+ / Loupedeck UI) ──────────────────────

  get name(): string {
    return 'record-gif';
  }

  get displayName(): string {
    return 'Record GIF';
  }

  get description(): string {
    return 'Start or stop a GIF screen recording. On stop, saves the GIF to ~/Pictures/GifRecorder and copies it to the clipboard.';
  }

  readonly groupName = 'GIF Recorder';

  // ─── Button Press Handler ─────────────────────────────────────────────────────

  async onKeyDown(): Promise<void> {
    if (this.recorder.recording) {
      await this.stopRecording();
    } else {
      await this.startRecording();
    }
  }

  // ─── Start ────────────────────────────────────────────────────────────────────

  private async startRecording(): Promise<void> {
    try {
      await this.recorder.start();
      console.log('[RecordAction] Recording started.');

      // TODO: Update button appearance to show "recording" state.
      // When the Logitech Node.js SDK exposes a setButtonTitle() or setImage() method,
      // call it here. Example (hypothetical API):
      //   this.setButtonTitle('● REC');
      //   this.setButtonImage('record-active');

    } catch (err) {
      console.error('[RecordAction] Failed to start recording:', err);
    }
  }

  // ─── Stop + Encode + Save + Clipboard ────────────────────────────────────────

  private async stopRecording(): Promise<void> {
    try {
      console.log('[RecordAction] Stopping and encoding...');

      const result = await this.recorder.stop();

      console.log(
        `[RecordAction] Done! ${result.frameCount} frames, ` +
        `${result.duration.toFixed(1)}s → ${result.filePath}`
      );

      // Copy the resulting GIF to the clipboard
      this.recorder.copyToClipboard(result.filePath);

      // Open the output folder so the user can find the file
      this.recorder.openOutputFolder();

      // TODO: Update button appearance back to idle state.
      // Example (hypothetical API):
      //   this.setButtonTitle('Record');
      //   this.setButtonImage('record-idle');

    } catch (err) {
      console.error('[RecordAction] Failed to stop/encode:', err);
    }
  }
}
