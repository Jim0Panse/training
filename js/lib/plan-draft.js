// Entwurf eines neuen Trainingsplans (#/neuer-plan, views/onboarding.js): die Workouts, die man sich nach der Umfrage ansieht und
// anpasst, bevor sie gelten. Er liegt nur im Speicher; erst adoptPlan() in lib/setup.js legt die Workouts an. Bearbeitet wird
// jedes im gewohnten Editor (#/neuer-plan/:id, views/template-edit.js), der dann hier statt in der Datenbank liest und speichert.

let D = null; // { a: Antworten, step, built, list: Workouts, first: so kamen sie aus der Umfrage, edited, open: aufgeklapptes }

const copy = (x) => JSON.parse(JSON.stringify(x));
let changed = null; // die Seite des Entwurfs, wenn sie gerade zu sehen ist

export const planDraft = () => D;
export const dropDraft = () => { D = null; };
export function onDraft(fn) { changed = fn; return () => { if (changed === fn) changed = null; }; }
/** Neuer Entwurf mit den Workouts aus der Umfrage; view: was die Seite sich merkt */
export function newDraft(list, view) { D = { ...view, list, first: copy(list), edited: false, open: list[0] ? list[0].id : null }; }
/** Alle Anpassungen zuruecknehmen */
export function resetDraft() { Object.assign(D, { list: copy(D.first), edited: false }); }

// Fuer den Editor, wie db.template(), db.putTemplate() und db.deleteTemplate()
export const draftStore = {
  get: (id) => (D ? D.list.find((t) => t.id === id) : null) || null,
  size: () => (D ? D.list.length : 0),
  put(t) {
    const i = D.list.findIndex((x) => x.id === t.id);
    if (i < 0) D.list.push(t); else D.list[i] = t;
    Object.assign(D, { edited: true, open: t.id });
  },
  /** -> Funktion, die es zurueckholt */
  remove(id) {
    const d = D, i = d.list.findIndex((t) => t.id === id), old = d.list[i], was = d.edited;
    d.list.splice(i, 1);
    d.edited = true;
    return () => { d.list.splice(i, 0, old); d.edited = was; if (changed) changed(); };
  },
};
