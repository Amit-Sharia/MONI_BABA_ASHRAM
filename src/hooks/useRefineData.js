import { useState, useEffect, useCallback } from 'react';

// Refine-like useTable hook
export function useTable({ resource, fetchFn, initialCurrent = 1, initialPageSize = 10 }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(initialCurrent);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [sorters, setSorters] = useState({ field: 'created_at', order: 'desc' });
  const [filters, setFilters] = useState([]);

  const fetchData = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      const res = await fetchFn();
      let list = res[resource] || res.data || [];

      // Apply filters
      filters.forEach(filter => {
        if (filter.value !== undefined && filter.value !== '') {
          list = list.filter(item => {
            const val = String(item[filter.field] || '').toLowerCase();
            return val.includes(String(filter.value).toLowerCase());
          });
        }
      });

      // Apply sorting
      if (sorters.field) {
        list = [...list].sort((a, b) => {
          const valA = a[sorters.field] ?? '';
          const valB = b[sorters.field] ?? '';

          if (typeof valA === 'string') {
            return sorters.order === 'desc' 
              ? String(valB).localeCompare(String(valA)) 
              : String(valA).localeCompare(String(valB));
          } else {
            return sorters.order === 'desc' 
              ? valB - valA 
              : valA - valB;
          }
        });
      }

      setData(list);
      setLoading(false);
    } catch (error) {
      console.error(`Error fetching resource ${resource}:`, error);
      setLoading(false);
    }
  }, [resource, fetchFn, filters, sorters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Pagination calculation
  const total = data.length;
  const paginatedData = data.slice((current - 1) * pageSize, current * pageSize);

  return {
    tableQueryResult: {
      data: paginatedData,
      loading,
      refetch: (isSilent = false) => fetchData(isSilent),
    },
    current,
    setCurrent,
    pageSize,
    setPageSize,
    total,
    sorters,
    setSorters,
    filters,
    setFilters,
  };
}

// Refine-like useForm hook
export function useForm({ fetchSingleFn, saveFn, id: initialId }) {
  const [id, setId] = useState(initialId);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState(null);

  const fetchItem = useCallback(async () => {
    if (!id) return;
    try {
      setFormLoading(true);
      const res = await fetchSingleFn(id);
      setFormData(res.data || res);
      setFormLoading(false);
    } catch (error) {
      console.error('Error fetching item:', error);
      setFormLoading(false);
    }
  }, [id, fetchSingleFn]);

  useEffect(() => {
    if (id) {
      fetchItem();
    }
  }, [id, fetchItem]);

  const onFinish = async (values) => {
    try {
      setFormLoading(true);
      await saveFn(id, values);
      setFormLoading(false);
      return { success: true };
    } catch (error) {
      setFormLoading(false);
      return { success: false, error };
    }
  };

  return {
    id,
    setId,
    formLoading,
    formData,
    onFinish,
  };
}
