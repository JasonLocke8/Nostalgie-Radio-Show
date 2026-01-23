import { registerPlugin } from '@capacitor/core';

interface NativeAudioPlayerPlugin {
  play(): Promise<void>;
  pause(): Promise<void>;
  stop(): Promise<void>;
  isPlaying(): Promise<{ isPlaying: boolean }>;
  addListener(eventName: 'playbackStateChanged', listenerFunc: (info: { isPlaying: boolean }) => void): Promise<any>;
}

const NativeAudioPlayer = registerPlugin<NativeAudioPlayerPlugin>('NativeAudioPlayer');

export class SimpleAudioPlayer {
  private streamUrl = 'https://nostalgie.radioca.st/stream';
  private isPlaying = false;
  private stateChangeCallback: ((isPlaying: boolean) => void) | null = null;

  constructor() {
    console.log('SimpleAudioPlayer initialized - using native Audio Service');
    
    // Escuchar cambios de estado desde el servicio nativo
    NativeAudioPlayer.addListener('playbackStateChanged', (info) => {
      console.log('Playback state changed:', info.isPlaying);
      this.isPlaying = info.isPlaying;
      if (this.stateChangeCallback) {
        this.stateChangeCallback(info.isPlaying);
      }
    });
  }

  onStateChange(callback: (isPlaying: boolean) => void) {
    this.stateChangeCallback = callback;
  }

  async play() {
    try {
      await NativeAudioPlayer.play();
      this.isPlaying = true;
      console.log('Audio playing');
    } catch (error) {
      console.error('Error playing audio:', error);
    }
  }

  async pause() {
    try {
      await NativeAudioPlayer.pause();
      this.isPlaying = false;
      console.log('Audio paused');
    } catch (error) {
      console.error('Error pausing audio:', error);
    }
  }

  async stop() {
    try {
      await NativeAudioPlayer.stop();
      this.isPlaying = false;
      console.log('Audio stopped');
    } catch (error) {
      console.error('Error stopping audio:', error);
    }
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const audioPlayer = new SimpleAudioPlayer();
