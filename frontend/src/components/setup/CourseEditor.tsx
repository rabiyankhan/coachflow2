'use client'
import { Plus, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { CourseItem } from '@/lib/types'

interface CourseEditorProps {
  courses: CourseItem[]
  onChange: (courses: CourseItem[]) => void
}

export function CourseEditor({ courses, onChange }: CourseEditorProps) {
  function add() {
    onChange([...courses, { name: '', fee_monthly: '', fee_annual: '', duration: '', description: '' }])
  }

  function remove(i: number) {
    onChange(courses.filter((_, idx) => idx !== i))
  }

  function update(i: number, key: keyof CourseItem, val: string) {
    const updated = [...courses]
    updated[i] = { ...updated[i], [key]: val }
    onChange(updated)
  }

  return (
    <div className="flex flex-col gap-4">
      {courses.map((course, i) => (
        <div key={i} className="p-4 border border-gray-100 rounded-xl bg-surface-50 relative group">
          <button
            onClick={() => remove(i)}
            className="absolute top-3 right-3 p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-50 hover:text-red-500 text-gray-400 transition-all"
          >
            <Trash2 size={14} />
          </button>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Input
                label="Course Name"
                value={course.name}
                onChange={e => update(i, 'name', e.target.value)}
                placeholder="e.g. JEE Mains Comprehensive"
              />
            </div>
            <Input label="Monthly Fee (₹)" value={course.fee_monthly || ''} onChange={e => update(i, 'fee_monthly', e.target.value)} placeholder="2500" />
            <Input label="Annual Fee (₹)" value={course.fee_annual || ''} onChange={e => update(i, 'fee_annual', e.target.value)} placeholder="24000" />
            <Input label="Duration" value={course.duration || ''} onChange={e => update(i, 'duration', e.target.value)} placeholder="1 Year" />
            <Input label="Short Description" value={course.description || ''} onChange={e => update(i, 'description', e.target.value)} placeholder="Classes 5 days/week" />
          </div>
        </div>
      ))}
      <Button variant="secondary" size="sm" onClick={add} className="self-start">
        <Plus size={14} /> Add Course
      </Button>
    </div>
  )
}
