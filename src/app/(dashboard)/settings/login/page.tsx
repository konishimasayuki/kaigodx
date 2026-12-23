import { settingsStore } from "@/lib/store";
import { PageTitle } from "@/components/ui";
import LoginForm from "@/components/settings/LoginForm";

export default async function Page() {
  const s = await settingsStore.get();
  return (
    <div>
      <PageTitle title="ログイン設定" subtitle="管理画面に入るときのIDとパスワード" />
      <LoginForm username={s.login.username} />
    </div>
  );
}
