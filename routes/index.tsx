import { define } from "../utils.ts";

export default define.page(function Home() {
  return (
    <>
      <canvas id="visualizer" aria-hidden="true"></canvas>

      <div class="app-shell">
        <header class="top-bar">
          <h1 class="brand">Golden</h1>
          <div class="top-actions">
            <span id="playerStatus" class="status-text" aria-live="polite">
              Choose a song
            </span>
            <button id="offlineButton" class="secondary-button" type="button">
              Save offline
            </button>
            <span id="offlineStatus" class="status-text" aria-live="polite">
            </span>
          </div>
        </header>

        <main class="music-layout">
          <section class="library-panel" aria-label="Album library">
            <div id="albumTabs" class="album-tabs" role="tablist"></div>
            <ol id="trackList" class="track-list"></ol>
          </section>

          <section class="deck-panel" aria-label="Tape player">
            <div class="now-playing">
              <p id="albumTitle" class="eyebrow">Album</p>
              <h2 id="trackTitle">No track selected</h2>
            </div>

            <div id="tapeStage" class="tape-stage">
              <div
                id="tapeShell"
                class="clear ma-r90 cutout tape stopped"
                role="button"
                tabIndex={0}
                aria-label="Play or pause"
              >
                <div class="transparency-sheet"></div>
                <div
                  class="tape-shell image-mask"
                  data-image-repeat="true"
                  data-mask-url="image/ma-r90-mask.png"
                >
                </div>
                <div
                  class="tape-gradient image-mask"
                  data-mask-url="image/ma-r90-mask.png"
                >
                </div>
                <div class="tab-left">
                  <div class="notch"></div>
                  <div class="ridge"></div>
                </div>
                <div class="tab-right">
                  <div class="notch"></div>
                  <div class="ridge"></div>
                </div>
                <div class="rail-left"></div>
                <div class="rail-right"></div>
                <div class="rail-middle">
                  <div class="rail-middle-outline">
                    <div class="tape-pad-holder">
                      <div class="tape-pad"></div>
                      <div class="tape-pad-line"></div>
                    </div>
                  </div>
                  <div class="screw-bm"></div>
                </div>
                <div class="screw-tl"></div>
                <div class="screw-tr"></div>
                <div class="screw-bl"></div>
                <div class="screw-br"></div>
                <div class="screw-tm"></div>
                <div class="left reel-mask"></div>
                <div class="right reel-mask"></div>
                <canvas class="connecting-tape"></canvas>
                <div class="left reel"></div>
                <div class="left spokes"></div>
                <div class="right reel"></div>
                <div class="right spokes"></div>
                <div class="progress-notches">
                  <div class="n1"></div>
                  <div class="n2"></div>
                  <div class="n3"></div>
                  <div class="n4"></div>
                  <div class="n5"></div>
                  <div class="n6"></div>
                  <div class="n7"></div>
                  <div class="n8"></div>
                  <div class="n9"></div>
                </div>
                <div id="tapeLabel" class="label">Golden</div>
              </div>
            </div>

            <div class="transport">
              <button id="prevButton" type="button" aria-label="Previous track">
                {"<<"}
              </button>
              <button id="playButton" type="button">Play</button>
              <button id="stopButton" type="button" aria-label="Stop">
                Stop
              </button>
              <button id="nextButton" type="button" aria-label="Next track">
                {">>"}
              </button>
              <button
                id="downloadButton"
                type="button"
                aria-label="Download track"
                title="Download track"
                disabled
              >
                <svg
                  class="download-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14" />
                </svg>
                <span class="download-label">Download</span>
              </button>
            </div>

            <div class="seek-row">
              <span id="currentTime">0:00</span>
              <input
                id="seekControl"
                type="range"
                min="0"
                max="1000"
                value="0"
                step="1"
                aria-label="Seek"
              />
              <span id="duration">0:00</span>
            </div>

            <audio
              id="audioPlayer"
              crossOrigin="anonymous"
              preload="metadata"
            >
            </audio>
          </section>
        </main>

        <aside class="bio-panel">
          <h2>Bio</h2>
          <p>
            Phoenix, Arizona MC Golden bridges veteran hip-hop roots with a
            new-generation sound, pulling inspiration from Redman, DMX, 2pac,
            Nas, John Coltrane, and Billie Holiday.
          </p>
        </aside>
      </div>
    </>
  );
});
