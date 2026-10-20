import { useState } from 'react'

import './ProductList.css'
import ProductFilters from './components/ProductFilters'
import ProductTable from './components/ProductTable'

const initialFilters = {
  keyword: '',
  status: undefined,
  stockStatus: undefined,
}

function ProductList() {
  const [filters, setFilters] = useState(initialFilters)

  // 接收查询组件提交的条件
  const handleSearch = (values) => {
    setFilters({
      keyword: values.keyword?.trim() || '',
      status: values.status,
      stockStatus: values.stockStatus,
    })
  }

  // 清空查询条件
  const handleReset = () => {
    setFilters(initialFilters)
  }

  return (
    <div className="product-page">
      <ProductFilters
        onSearch={handleSearch}
        onReset={handleReset}
      />

      <section className="product-table-section">
        <ProductTable filters={filters} />
      </section>
    </div>
  )
}

export default ProductList
