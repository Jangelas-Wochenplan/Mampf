import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, CookingPot, X } from "lucide-react";
import type { Recipe } from "../../types";
import { formatQuantity } from "../../lib/format";
import RecipeArtwork from "./RecipeArtwork";
import { useDialogFocus } from "../../hooks/use-dialog-focus";

interface CookingModeProps {
  recipe: Recipe;
  onClose: () => void;
}

export default function CookingMode({ recipe, onClose }: CookingModeProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [servings, setServings] = useState(4);
  const [done, setDone] = useState(false);
  const dialogRef = useDialogFocus<HTMLDivElement>(onClose);
  const steps = recipe.recipe_steps.slice().sort((a, b) => a.position - b.position);
  const step = steps[stepIndex];
  const progress = steps.length ? ((stepIndex + 1) / steps.length) * 100 : 100;

  return (
    <div className="cooking-overlay" role="dialog" aria-modal="true" aria-label="Kochmodus" ref={dialogRef} tabIndex={-1}>
      <header className="cooking-topbar">
        <div className="cooking-brand"><span className="brand-mark">m</span><span>Kochmodus</span></div>
        <div className="cooking-recipe-name">
          <RecipeArtwork className="cooking-recipe-thumb" imageUrl={recipe.image_url} showEmoji={false} />
          <span>{recipe.title}</span>
        </div>
        <button className="icon-button cooking-close" onClick={onClose} aria-label="Kochmodus schließen">
          <X size={20} />
        </button>
      </header>
      {!done && steps.length > 0 ? (
        <main className="cooking-content">
          <div className="cooking-progress-label">
            <span>Schritt {stepIndex + 1} von {steps.length}</span>
            <label>
              Portionen
              <select value={servings} onChange={(event) => setServings(Number(event.target.value))}>
                {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((count) => <option key={count} value={count}>{count}</option>)}
              </select>
            </label>
          </div>
          <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
          <div className="cooking-step-number">{String(stepIndex + 1).padStart(2, "0")}</div>
          <p className="eyebrow"><CookingPot size={15} /> Jetzt wird gekocht</p>
          <h1>{step.instruction}</h1>
          {step.step_ingredients.length > 0 && (
            <section className="step-ingredients">
              <h2>Für diesen Schritt</h2>
              <div className="step-ingredient-pills">
                {step.step_ingredients.map((item) => (
                  <span key={item.id}>
                    <strong>{formatQuantity(item.quantity, item.unit, servings)}</strong>
                    {" "}{item.recipe_ingredient?.name ?? "Zutat"}
                  </span>
                ))}
              </div>
            </section>
          )}
          <div className="cooking-navigation">
            <button
              className="button button-quiet"
              onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
              disabled={stepIndex === 0}
            >
              <ArrowLeft size={17} /> Zurück
            </button>
            {stepIndex < steps.length - 1 ? (
              <button className="button button-primary" onClick={() => setStepIndex((current) => current + 1)}>
                Nächster Schritt <ArrowRight size={17} />
              </button>
            ) : (
              <button className="button button-primary" onClick={() => setDone(true)}>
                Fertig kochen <Check size={17} />
              </button>
            )}
          </div>
        </main>
      ) : (
        <main className="cooking-content cooking-finished">
          <div className="finished-mark"><Check size={34} /></div>
          <p className="eyebrow">{done ? "Guten Appetit" : "Zubereitung fehlt"}</p>
          <h1>{done ? "Das sieht nach einem guten Essen aus." : "Für dieses Rezept sind noch keine Schritte hinterlegt."}</h1>
          <p>{done ? `${recipe.title} ist fertig. Lasst es euch schmecken!` : "Füge im Rezepteditor die Zubereitungsschritte hinzu."}</p>
          <button className="button button-primary" onClick={onClose}>
            {done ? "Zurück zum Wochenplan" : "Kochmodus schließen"}
          </button>
        </main>
      )}
    </div>
  );
}
