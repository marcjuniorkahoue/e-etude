import FormLogin from '@/components/FormLogin'

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ info?: string }>
}) {
  const { info } = await searchParams
  return <FormLogin info={info} />
}