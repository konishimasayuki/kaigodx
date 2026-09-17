import { PageTitle, Card, Badge } from "@/components/ui";

const IDEAS = [
  {
    day: "月曜",
    genre: "商品紹介",
    draft:
      "【今週のおすすめ】食事エプロン ポケット付ジュニアは、防水加工でこぼれた食べ物をしっかりキャッチ。お手入れも簡単です。詳しくはプロフィールのリンクから🍽️ #介護用品 #医療的ケア児",
  },
  {
    day: "水曜",
    genre: "介護Tips",
    draft:
      "とろみ剤を使うときのコツ、知っていますか?温かい飲み物は少し冷ましてから混ぜると、ダマになりにくくなります。日々のケアに小さな工夫を✨ #介護のヒント #とろみ調整",
  },
  {
    day: "金曜",
    genre: "お客様の声・相談案内",
    draft:
      "「胃ろうのケア、これで合ってるのか不安で…」というお声をよくいただきます。20分2,000円のオンライン相談で、専門的な視点から一緒に確認しませんか?ご予約はプロフィールから💬",
  },
];

export default function SnsPage() {
  return (
    <div>
      <PageTitle title="SNS投稿ネタ・下書き" subtitle="曜日ごとのジャンル設定とAI下書き(デモ)" />

      <div className="space-y-4">
        {IDEAS.map((idea) => (
          <Card key={idea.day} className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <Badge color="blue">{idea.day}</Badge>
              <span className="text-xs text-slate-400">{idea.genre}</span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{idea.draft}</p>
          </Card>
        ))}
      </div>

      <p className="text-xs text-slate-400 mt-6">
        ※ 本画面はデモ表示です。実装時はPostaの投稿文生成・ネタ提供機能と連携し、実際にAIが下書きを生成します。
      </p>
    </div>
  );
}
