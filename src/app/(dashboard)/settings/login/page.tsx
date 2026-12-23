import { getAuth } from "@/lib/auth";
import { PageTitle } from "@/components/ui";
import LoginForm from "@/components/settings/LoginForm";

export default async function Page() {
  const { username } = await getAuth();
  return (
    <div>
      <PageTitle title="ログイン設定" subtitle="管理画面に入るときのIDとパスワード" />
      <LoginForm username={username} />
    </div>
  );
}
