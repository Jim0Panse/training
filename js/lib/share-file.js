// Eine Datei aus der App herausgeben: ueber das iOS-Teilen-Menue, sonst als Download.
// Nur hier verlaesst etwas das Geraet, und nur, wenn der Nutzer es antippt (Backup, Workout-Bild).

function toFile(blob, name) {
  try { return new File([blob], name, { type: blob.type }); } catch (e) { return null; }
}

/** Gibt es das Teilen-Menue fuer Dateien? Am Rechner wird stattdessen heruntergeladen. */
function canShare(file) {
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  return !!(file && coarse && navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
}
/** Vorab fuer die Beschriftung eines Knopfs */
export const canShareType = (type, name) => canShare(toFile(new Blob(['x'], { type }), name));

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Muss direkt aus einem Tipp heraus aufgerufen werden (vor dem ersten await),
 * sonst blockiert iOS das Teilen-Menue.
 * -> { shared } oder { cancelled: true }
 */
export async function shareFile(blob, name) {
  const file = toFile(blob, name);
  if (canShare(file)) {
    try {
      await navigator.share({ files: [file] }); // nur die Datei: ein Text dazu kaeme als zweite Nachricht an
      return { shared: true };
    } catch (e) {
      if (e && e.name === 'AbortError') return { cancelled: true };
      // Teilen nicht moeglich -> Download
    }
  }
  download(blob, name);
  return { shared: false };
}
