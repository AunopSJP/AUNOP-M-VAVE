import type { Project, StudioExportFormat } from './types';
import { projectToMidiBytes } from './midi-file';
import { renderProjectToBuffer } from './studio-audio';
import { downloadBlob, safeFilename } from './utils';

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
}

export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const channels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const frames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = frames * blockAlign;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);
  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  const channelData: Float32Array[] = [];
  for (let channel = 0; channel < channels; channel += 1) channelData.push(buffer.getChannelData(channel));

  let offset = 44;
  for (let i = 0; i < frames; i += 1) {
    for (let channel = 0; channel < channels; channel += 1) {
      const sample = Math.max(-1, Math.min(1, channelData[channel][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}

function floatTo16BitPCM(input: Float32Array): Int16Array {
  const output = new Int16Array(input.length);
  for (let i = 0; i < input.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, input[i]));
    output[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
  }
  return output;
}

async function audioBufferToMp3Blob(buffer: AudioBuffer): Promise<Blob> {
  const lame = await import('@breezystack/lamejs');
  const channels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const encoder = new lame.Mp3Encoder(channels, sampleRate, 192);
  const left = floatTo16BitPCM(buffer.getChannelData(0));
  const right = channels > 1 ? floatTo16BitPCM(buffer.getChannelData(1)) : left;
  const blockSize = 1152;
  const chunks: Uint8Array[] = [];
  for (let i = 0; i < left.length; i += blockSize) {
    const leftChunk = left.subarray(i, i + blockSize);
    const rightChunk = right.subarray(i, i + blockSize);
    const encoded = channels > 1 ? encoder.encodeBuffer(leftChunk, rightChunk) : encoder.encodeBuffer(leftChunk);
    if (encoded.length > 0) chunks.push(new Uint8Array(encoded));
  }
  const tail = encoder.flush();
  if (tail.length > 0) chunks.push(new Uint8Array(tail));
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return new Blob([merged], { type: 'audio/mpeg' });
}

export interface ExportResult {
  filename: string;
  format: StudioExportFormat;
  seconds: number;
}

export async function exportProject(
  project: Project,
  format: StudioExportFormat,
  patch: Parameters<typeof renderProjectToBuffer>[1],
  macros: Parameters<typeof renderProjectToBuffer>[2],
): Promise<ExportResult> {
  const base = safeFilename(project.title || 'keywave-song');
  if (format === 'midi') {
    const bytes = projectToMidiBytes(project);
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: 'audio/midi' });
    downloadBlob(blob, `${base}.mid`);
    return { filename: `${base}.mid`, format, seconds: 0 };
  }
  const buffer = await renderProjectToBuffer(project, patch, macros);
  if (format === 'wav') {
    const blob = audioBufferToWavBlob(buffer);
    downloadBlob(blob, `${base}.wav`);
    return { filename: `${base}.wav`, format, seconds: buffer.duration };
  }
  const mp3 = await audioBufferToMp3Blob(buffer);
  downloadBlob(mp3, `${base}.mp3`);
  return { filename: `${base}.mp3`, format, seconds: buffer.duration };
}

export function exportMidiBlob(project: Project): Blob {
  const bytes = projectToMidiBytes(project);
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: 'audio/midi' });
}
