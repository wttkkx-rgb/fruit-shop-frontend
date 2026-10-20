import { Navigate, useLocation } from 'react-router'

import { isMerchantLoggedIn } from '../utils/authStorage'

function ProtectedRoute({ children }) {
  const location = useLocation()

  if (!isMerchantLoggedIn()) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
        }}
      />
    )
  }

  return children
}

export default ProtectedRoute
