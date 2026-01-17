// @ts-nocheck
'use client';

import { useState, useEffect } from 'react';
import { db } from '@/infrastructure/firebase/config';
import { collection, getDocs, query, where } from 'firebase/firestore';

interface Option {
  id: string;
  name: string;
}

interface DynamicSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  collectionName: string;
  filterKey?: string;
  filterValue?: string;
  placeholder?: string;
  required?: boolean;
}

const DynamicSelect: React.FC<DynamicSelectProps> = ({
  label,
  value,
  onChange,
  collectionName,
  filterKey,
  filterValue,
  placeholder = 'Sélectionner...',
  required = false,
}) => {
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchOptions = async () => {
      setLoading(true);
      try {
        let q = collection(db, collectionName);
        if (filterKey && filterValue) {
          q = query(collection(db, collectionName), where(filterKey, '==', filterValue));
        }
        const snapshot = await getDocs(q);
        setOptions(snapshot.docs.map((doc) => ({ id: doc.id, name: doc.data().name })));
      } catch (err) {
        console.error(`[DynamicSelect] Erreur lors du chargement de ${collectionName}:`, err);
      } finally {
        setLoading(false);
      }
    };

    fetchOptions();
  }, [collectionName, filterKey, filterValue]);

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
        required={required}
        disabled={loading}
      >
        <option value="">{loading ? 'Chargement...' : placeholder}</option>
        {options.map((option) => (
          <option key={option.id} value={option.name}>
            {option.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default DynamicSelect;