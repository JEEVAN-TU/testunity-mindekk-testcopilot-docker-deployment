// utils/getSidebarState.ts
import { cookies } from 'next/headers'

/**
 * Retrieves the sidebar state from cookies.
 * @returns {Promise<boolean>} - True if sidebar state is "true", otherwise false.
 */
export async function getSidebarState(): Promise<boolean> {
  const cookieStore = await cookies() // Await the Promise
  return cookieStore.get('sidebar_state')?.value === 'true' || false
}
