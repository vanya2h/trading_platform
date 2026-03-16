import { redirect, useLoaderData, useFetcher, Link } from 'react-router'
import { getPrisma } from '../server/db.server'
import { Field, Input } from '../components/Field'
import type { Route } from './+types/settings'

export async function loader() {
  const db = await getPrisma()
  const settings = await db.settings.findUnique({ where: { id: 'default' } })
  return { accountBalance: settings?.accountBalance ?? 0 }
}

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData()
  const db = await getPrisma()
  await db.settings.upsert({
    where: { id: 'default' },
    update: { accountBalance: parseFloat(String(form.get('accountBalance'))) || 0 },
    create: { id: 'default', accountBalance: parseFloat(String(form.get('accountBalance'))) || 0 },
  })
  return redirect('/settings')
}

export default function SettingsPage() {
  const { accountBalance } = useLoaderData<typeof loader>()
  const fetcher = useFetcher()
  const loading = fetcher.state === 'submitting'

  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center gap-4">
        <Link to="/" className="text-zinc-500 hover:text-zinc-100 text-sm transition-colors">
          ← Journal
        </Link>
        <span className="text-zinc-700">·</span>
        <h1 className="text-sm font-medium text-zinc-100">Settings</h1>
      </header>

      <main className="px-6 py-6 max-w-lg mx-auto">
        <section className="flex flex-col gap-4">
          <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Account</h2>

          <fetcher.Form method="post" className="flex flex-col gap-4">
            <Field label="Account balance" hint="Used to calculate risk % on each trade">
              {(id) => (
                <Input
                  id={id}
                  name="accountBalance"
                  type="number"
                  min="0"
                  step="any"
                  defaultValue={accountBalance}
                  placeholder="10000"
                />
              )}
            </Field>

            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving…' : 'Save'}
            </button>
          </fetcher.Form>
        </section>
      </main>
    </div>
  )
}
