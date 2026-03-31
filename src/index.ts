import { PluginSDK, LoggerLevel } from '@logitech/plugin-sdk';
import { RecordAction } from './actions/RecordAction';

/**
 * GIF Recorder — Logitech Actions Plugin
 *
 * Registers a single "Record GIF" action that can be mapped to any
 * button on a compatible Logitech device (MX Creative Console, Loupedeck, etc.)
 *
 * Press once  → start recording
 * Press again → stop, encode, save GIF, copy to clipboard
 */
const pluginSDK = new PluginSDK({ logLevel: LoggerLevel.DEBUG });

pluginSDK.registerAction(new RecordAction(pluginSDK));

pluginSDK.connect().catch((err: Error) => {
  console.error('[GifRecorder] Failed to connect to Logi Plugin Service:', err);
  process.exit(1);
});
