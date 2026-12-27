import type { Metadata } from "next";
import Booking from "@/components/shop/Booking";
import { todayJST } from "@/lib/tax";
import { CONSULT, yenJa } from "@/lib/shop";

export const metadata: Metadata = { title: "オンライン相談" };

export default function Page() {
  return (
    <div className="sh-wrap sh-page">
      <h1>オンライン相談</h1>
      <p className="sh-lead">
        日々の介護で困っていることを、ビデオ通話で相談できます。{CONSULT.minutes}分 {yenJa(CONSULT.price)}(税込)です。
      </p>
      <div className="sh-cols">
        <div className="sh-prose">
          <h2>こんなことを相談できます</h2>
          <ul>
            <li>食事に時間がかかる、姿勢が安定しない</li>
            <li>着替えや入浴の介助がむずかしくなってきた</li>
            <li>外出のときに持っていく物、車いすまわりの用品</li>
            <li>どの用品を選べばよいか分からない</li>
          </ul>
          <h2>相談の流れ</h2>
          <ol>
            <li>希望の日時と、相談したいことを選びます。</li>
            <li>カードで{yenJa(CONSULT.price)}をお支払いいただくと、予約が決まります。</li>
            <li>メールで届くURLを、時間になったら開きます。アプリの登録はいりません。</li>
          </ol>
          <h2>ご確認ください</h2>
          <p>診断や治療、医療的ケアの方法についての指示はできません。体調や医療的ケアについては、かかりつけの医師・看護師にご相談ください。急なときは、迷わず医療機関へ連絡してください。</p>
        </div>
        <aside className="sh-side">
          <h2>日時を選ぶ</h2>
          <Booking today={todayJST()} />
        </aside>
      </div>
    </div>
  );
}
