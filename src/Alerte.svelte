<script lang="ts">
  // Une erreur d'écran (DEC-21) : le pictogramme, ce qui s'est passé en gras, le conseil, et au besoin « Réessayer ».
  let { message, reessayer }: { message: string; reessayer?: () => void } = $props();

  // La première phrase dit ce qui s'est passé, la suite ce qu'il faut faire.
  const phrases = $derived(message.split(/(?<=[.?!]) /));
</script>

<div class="alerte" role="alert">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5v.01" />
  </svg>
  <p class="quoi">{phrases[0]}</p>
  {#if phrases.length > 1}<p>{phrases.slice(1).join(" ")}</p>{/if}
  {#if reessayer}<button type="button" class="btn-secondaire" onclick={reessayer}>Réessayer</button>{/if}
</div>

<style>
  .alerte {
    display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 4px 10px;
    padding: 14px 14px 14px 12px; border-radius: var(--radius-control);
    background: var(--color-danger-soft); border-left: 3px solid var(--color-danger); color: var(--color-ink-2);
  }
  svg { width: 22px; height: 22px; margin-top: 1px; color: var(--color-danger); grid-row: 1; }
  p { margin: 0; grid-column: 2; }
  .quoi { color: var(--color-ink); font-weight: 600; }
  .btn-secondaire { grid-column: 2; margin-top: 8px; min-height: 44px; }
</style>
