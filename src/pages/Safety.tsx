import { Card, Page } from '../components/ui'

/** Consignes de sécurité, consultables à tout moment depuis le menu Plus. */
export default function Safety() {
  return (
    <Page title="Sécurité" subtitle="Cœur et malaises vagaux" back="/plus">
      <Card>
        <h2 className="mb-2 text-lg font-bold">Pour éviter le malaise</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-gray-300">
          <li>Mange dans les 1-2 h avant la séance et garde de l'eau à portée.</li>
          <li>Souffle pendant l'effort, jamais d'apnée.</li>
          <li>Relève-toi lentement après les exercices au sol ou sur un banc.</li>
          <li>Termine toujours par 5-10 min de marche, jamais d'arrêt brutal.</li>
        </ul>
      </Card>

      <Card>
        <h2 className="mb-2 text-lg font-bold">Si tu te sens mal</h2>
        <ol className="list-decimal space-y-1.5 pl-5 text-gray-300">
          <li><b>Assieds-toi ou allonge-toi</b> tout de suite.</li>
          <li>Allongé : <b>surélève les jambes</b> (sur un banc, un sac).</li>
          <li><b>Respire lentement</b> : inspire 4 s, expire 6 s.</li>
          <li>Bois un peu d'eau, prends du sucre si tu en as.</li>
          <li>Préviens quelqu'un de la salle.</li>
          <li>Relève-toi <b>très progressivement</b> : 2 min assis avant de te lever.</li>
        </ol>
      </Card>

      <Card className="border-rose-500/30 bg-rose-500/10">
        <p className="font-semibold">Arrête la séance si : palpitations inhabituelles, vertige, vision trouble, douleur dans la poitrine, essoufflement anormal.</p>
        <p className="mt-2">Si la douleur thoracique ou le malaise <b>persiste</b> : appelle le <b>15</b> ou le <b>112</b>.</p>
        <div className="mt-3 flex gap-2">
          <a href="tel:15" className="flex-1 rounded-2xl bg-rose-600 py-3 text-center text-lg font-bold text-white">Appeler le 15</a>
          <a href="tel:112" className="flex-1 rounded-2xl bg-rose-600 py-3 text-center text-lg font-bold text-white">Appeler le 112</a>
        </div>
      </Card>

      <p className="px-1 pb-4 text-xs text-muted">
        Cette app n'est pas un dispositif médical : elle ne remplace pas l'avis de ton médecin ou de ton cardiologue.
      </p>
    </Page>
  )
}
