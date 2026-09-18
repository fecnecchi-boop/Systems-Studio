"use client";

import { useTreino } from "@/treino/store";

/*
 * Aviso de primeira abertura. Não é modal decorativo: é a única tela em
 * que o app diz o que ele não é. Fica bloqueando até o usuário confirmar,
 * e o texto não é escondido atrás de um link.
 */
export function Onboarding() {
  const { data, dispatch, hydrated } = useTreino();

  if (!hydrated || data.settings.onboardedAt !== null) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/90 p-4 backdrop-blur-sm sm:items-center"
    >
      <div className="w-full max-w-md rounded-2xl border border-ink-4 bg-ink-2 p-6">
        <p className="type-label text-ash">Antes de começar</p>
        <h1 id="onboarding-title" className="type-lg mt-3 stretch-tight">
          Este app é um registro de treino e não substitui orientação
          profissional.
        </h1>

        <div className="mt-5 space-y-3 text-sm leading-relaxed text-bone-3">
          <p>
            Ele anota o que você levantou e calcula quando dá para subir a
            carga. Quem avalia técnica, dor e o seu caso específico é um
            educador físico — de preferência olhando você treinar.
          </p>
          <p>
            <strong className="text-bone">
              Não existe contagem de caloria, dieta nem meta de percentual de
              gordura aqui.
            </strong>{" "}
            Você está em fase de crescimento: o caminho é treinar com
            progressão, comer o suficiente e dormir de 8 a 10 horas. Sobre
            comida, quem orienta são seus pais e um nutricionista ou pediatra.
          </p>
          <p>
            Seus dados ficam salvos só neste navegador, neste aparelho. Nada
            sai daqui — e por isso, limpar os dados do site apaga o histórico.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            dispatch({
              type: "patch_settings",
              patch: { onboardedAt: Date.now() },
            })
          }
          className="tap mt-6 w-full rounded-xl bg-bone px-4 py-3 font-medium text-ink transition-opacity hover:opacity-90"
        >
          Entendi, começar
        </button>
      </div>
    </div>
  );
}
