import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as child_process from 'child_process';
import screenshot from 'screenshot-desktop';
import GIFEncoder from 'gif-encoder-2';
import Jimp from 'jimp';

export interface RecordingResult {
  filePath: string;
  frameCount: number;
  duration: number; // seconds
}

export class ScreenRecorder {
  private isRecording = false;
  private frames: Buffer[] = [];
  private intervalId: NodeJS.Timeout | null = null;
  private startTime: number = 0;

  // GIF settings — tweak these to balance quality vs. file size
  private readonly fps = 8;           // Frames per second (lower = smaller file)
  private readonly maxWidth = 1280;   // Scale down if screen is wider than this
  private readonly quality = 10;      // GIF quality: 1 (best) to 30 (worst)

  // Output folder: ~/Pictures/GifRecorder/
  private readonly outputDir: string;

  constructor() {
    this.outputDir = path.join(os.homedir(), 'Pictures', 'GifRecorder');
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  get recording(): boolean {
    return this.isRecording;
  }

  get outputDirectory(): string {
    return this.outputDir;
  }

  // ─── Start Recording ────────────────────────────────────────────────────────

  async start(): Promise<void> {
    if (this.isRecording) return;

    console.log('[GifRecorder] Starting recording...');
    this.isRecording = true;
    this.frames = [];
    this.startTime = Date.now();

    this.intervalId = setInterval(async () => {
      if (!this.isRecording) return;
      try {
        const imgBuffer = await screenshot({ format: 'png' });
        this.frames.push(imgBuffer);
      } catch (err) {
        console.error('[GifRecorder] Screenshot error:', err);
      }
    }, Math.floor(1000 / this.fps));
  }

  // ─── Stop Recording & Encode ─────────────────────────────────────────────────

  async stop(): Promise<RecordingResult> {
    if (!this.isRecording) {
      throw new Error('Not currently recording.');
    }

    this.isRecording = false;
    const duration = (Date.now() - this.startTime) / 1000;

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    if (this.frames.length === 0) {
      throw new Error('No frames were captured.');
    }

    console.log(`[GifRecorder] Stopped. Captured ${this.frames.length} frames over ${duration.toFixed(1)}s. Encoding...`);

    const filePath = await this.encodeGif();

    return { filePath, frameCount: this.frames.length, duration };
  }

  // ─── Copy to Clipboard ───────────────────────────────────────────────────────

  copyToClipboard(filePath: string): void {
    try {
      if (process.platform === 'win32') {
        // On Windows: copy the image file to clipboard using PowerShell
        const script = `
          Add-Type -AssemblyName System.Windows.Forms;
          Add-Type -AssemblyName System.Drawing;
          $img = [System.Drawing.Image]::FromFile('${filePath.replace(/\\/g, '\\\\')}');
          [System.Windows.Forms.Clipboard]::SetImage($img);
          $img.Dispose();
        `.trim();
        child_process.execSync(`powershell -Command "${script}"`, { timeout: 5000 });
        console.log('[GifRecorder] GIF copied to clipboard (Windows).');
      } else if (process.platform === 'darwin') {
        // On macOS: use osascript to copy the file to clipboard
        child_process.execSync(
          `osascript -e 'set the clipboard to (read (POSIX file "${filePath}") as GIF picture)'`,
          { timeout: 5000 }
        );
        console.log('[GifRecorder] GIF copied to clipboard (macOS).');
      } else {
        console.warn('[GifRecorder] Clipboard copy not supported on this platform.');
      }
    } catch (err) {
      console.error('[GifRecorder] Clipboard copy failed:', err);
    }
  }

  // ─── Open Output Folder ──────────────────────────────────────────────────────

  openOutputFolder(): void {
    try {
      if (process.platform === 'win32') {
        child_process.exec(`explorer "${this.outputDir}"`);
      } else if (process.platform === 'darwin') {
        child_process.exec(`open "${this.outputDir}"`);
      } else {
        child_process.exec(`xdg-open "${this.outputDir}"`);
      }
    } catch (err) {
      console.error('[GifRecorder] Could not open output folder:', err);
    }
  }

  // ─── Private: GIF Encoding ───────────────────────────────────────────────────

  private async encodeGif(): Promise<string> {
    // Determine output dimensions from the first frame
    const firstImage = await Jimp.read(this.frames[0]);
    const { width, height } = firstImage.bitmap;

    const scale = Math.min(1, this.maxWidth / width);
    const outWidth = Math.floor(width * scale);
    const outHeight = Math.floor(height * scale);

    console.log(`[GifRecorder] Encoding ${this.frames.length} frames at ${outWidth}x${outHeight}...`);

    // Set up the GIF encoder
    const encoder = new GIFEncoder(outWidth, outHeight, 'neuquant', true, this.frames.length);
    encoder.setDelay(Math.floor(1000 / this.fps));
    encoder.setRepeat(0);      // 0 = loop forever
    encoder.setQuality(this.quality);
    encoder.start();

    for (let i = 0; i < this.frames.length; i++) {
      const image = await Jimp.read(this.frames[i]);
      if (scale < 1) {
        image.resize(outWidth, outHeight);
      }
      // Jimp bitmap.data is a Buffer of RGBA bytes — same format GIFEncoder expects
      encoder.addFrame(image.bitmap.data as unknown as Uint8ClampedArray);

      if (i % 10 === 0) {
        console.log(`[GifRecorder] Encoded frame ${i + 1}/${this.frames.length}`);
      }
    }

    encoder.finish();

    // Build a timestamped filename and write to disk
    const timestamp = new Date()
      .toISOString()
      .replace(/T/, '_')
      .replace(/:/g, '-')
      .slice(0, 19);
    const filename = `recording_${timestamp}.gif`;
    const filePath = path.join(this.outputDir, filename);

    const gifBuffer = Buffer.from(encoder.out.getData());
    fs.writeFileSync(filePath, gifBuffer);

    console.log(`[GifRecorder] Saved to: ${filePath} (${(gifBuffer.length / 1024).toFixed(1)} KB)`);
    return filePath;
  }
}
