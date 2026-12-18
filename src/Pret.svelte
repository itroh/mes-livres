<script lang="ts">
  // La pastille du prêt (DEC-22) : le texte porte l'information ; la couleur et le pictogramme la redoublent.
  let { sens, nom }: { sens: "a" | "par"; nom: string } = $props();
</script>

<span class="pastille" class:par={sens === "par"}>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <!-- Prêté à : une personne, le livre est chez elle. Prêté par : une étiquette, le livre n'est pas à moi. -->
    <path d={sens === "a" ? "M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c1-4 3.5-6 7-6s6 2 7 6" : "M3 3h8l10 10-8 8L3 13zM7.5 7.5h.01"} />
  </svg>
  {sens === "a" ? "Prêté à" : "Prêté par"} {nom}
</span>

<style>
  .pastille {
    display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 2px 10px;
    border-radius: 999px; background: var(--color-accent-soft); color: var(--color-accent-soft-ink);
    font-size: 0.875rem; font-weight: 600; overflow-wrap: anywhere;
  }
  .par { background: var(--color-aplat); color: var(--color-ink); }
  svg { width: 16px; height: 16px; flex: none; }
</style>
