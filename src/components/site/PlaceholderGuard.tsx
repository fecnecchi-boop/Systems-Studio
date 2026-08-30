import {
  BUILT_SYSTEMS,
  FOUNDERS,
  WHATSAPP_IS_PLACEHOLDER,
} from "@/content/site.config";

/**
 * Aviso de desenvolvimento. Existe por um motivo só: impedir que o site vá
 * ao ar com o número de WhatsApp falso — o CTA é a única conversão da
 * página, e um número inválido faz o site inteiro deixar de funcionar sem
 * dar nenhum sinal de erro.
 *
 * Nunca aparece em produção: o `NODE_ENV` é substituído no build e o
 * componente inteiro é removido do bundle.
 */
export function PlaceholderGuard() {
  if (process.env.NODE_ENV === "production") return null;

  const pending: string[] = [];
  if (WHATSAPP_IS_PLACEHOLDER) pending.push("número do WhatsApp");
  const names = FOUNDERS.filter((f) => f.placeholder).length;
  if (names) pending.push(`${names} nomes de sócios`);
  const systems = BUILT_SYSTEMS.filter((s) => s.placeholder).length;
  if (systems) pending.push(`${systems} descrições de sistema`);

  if (!pending.length) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[90] border-t-2 border-ink bg-bone px-4 py-2.5 text-ink">
      <p className="type-meta mx-auto max-w-6xl">
        <strong className="font-semibold">Somente em desenvolvimento —</strong>{" "}
        falta preencher em{" "}
        <code className="font-mono">src/content/site.config.ts</code>:{" "}
        {pending.join(" · ")}.
      </p>
    </div>
  );
}
