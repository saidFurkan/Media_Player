export interface Track {
  readonly name: string;
  readonly url: string;
}

/** The list of local files, its play order and the current track. */
export class Playlist {
  tracks: Track[] = [];
  current: Track | null = null;
  shuffled = false;
  #addedOrder: Track[] = [];

  /** Adds files and returns the names that were skipped because they are already listed. */
  addFiles(files: Iterable<File>): string[] {
    const duplicates: string[] = [];
    for (const file of files) {
      if (this.tracks.some((track) => track.name === file.name)) {
        duplicates.push(file.name);
        continue;
      }
      const track = { name: file.name, url: URL.createObjectURL(file) };
      this.tracks.push(track);
      this.#addedOrder.push(track);
    }
    return duplicates;
  }

  /** Moves to the next (1) or previous (-1) track, wrapping around at the ends. */
  step(offset: 1 | -1): Track | null {
    const index = this.current ? this.tracks.indexOf(this.current) : offset === 1 ? -1 : 0;
    this.current = this.tracks.at((index + offset) % this.tracks.length) ?? null;
    return this.current;
  }

  toggleShuffle(random: () => number = Math.random): void {
    this.shuffled = !this.shuffled;
    this.tracks = [...this.#addedOrder];
    if (!this.shuffled) return;
    // Fisher-Yates shuffle
    for (let i = this.tracks.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [this.tracks[i], this.tracks[j]] = [this.tracks[j]!, this.tracks[i]!];
    }
  }
}
