import { useState, useEffect, useRef } from 'react';
import { ChevronDown, User as UserIcon } from 'lucide-react';
import { api } from '../api/client';
import type { User } from '../types';

interface UserSelectorProps {
  selectedUserId: string;
  onSelect: (userId: string) => void;
}

export function UserSelector({ selectedUserId, onSelect }: UserSelectorProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api
      .getUsers()
      .then((data) => {
        setUsers(data.users);
        if (!selectedUserId && data.users.length > 0) {
          onSelect(data.users[0].id);
        }
      })
      .catch(() => setError('Не удалось загрузить пользователей'));
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selected = users.find((u) => u.id === selectedUserId);

  if (error) {
    return (
      <div className="text-sm text-rose-600">{error}</div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-surface-300
                   bg-white hover:bg-surface-50 transition-colors text-sm"
      >
        <UserIcon size={16} className="text-surface-500" />
        <span className="font-medium">
          {selected ? selected.name : 'Выберите пользователя'}
        </span>
        {selected && (
          <span className="text-surface-500 text-xs">{selected.role}</span>
        )}
        <ChevronDown size={14} className="text-surface-400" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-1 w-64 bg-white border border-surface-200
                     rounded-lg shadow-lg z-50 py-1 animate-in"
          style={{ animation: 'fadeIn 100ms ease-out' }}
        >
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => {
                onSelect(user.id);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 hover:bg-surface-50 transition-colors
                         flex flex-col gap-0.5 ${
                           user.id === selectedUserId ? 'bg-accent-50' : ''
                         }`}
            >
              <span className="text-sm font-medium text-surface-900">
                {user.name}
              </span>
              <span className="text-xs text-surface-500">
                {user.role} / {user.department}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
