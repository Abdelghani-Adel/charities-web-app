import { getRouteApi } from '@tanstack/react-router'

const appRoute = getRouteApi('/_app')

/** The signed-in user. Only for components inside the app shell. */
export const useUser = () => appRoute.useRouteContext().user
