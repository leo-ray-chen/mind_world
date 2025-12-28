import React, { useState } from 'react';
import { Settings, RefreshCw, Tag as TagIcon, Plus, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Tag, PriorityId } from '../types';
import { PRIORITIES } from '../constants';

interface ControlPanelProps {
  currentInterval: number;
  onApplyInterval: (val: number) => void;
  tags: Tag[];
  onAddTag: (name: string, priority: PriorityId) => void;
  onDeleteTag: (name: string) => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  currentInterval,
  onApplyInterval,
  tags,
  onAddTag,
  onDeleteTag,
}) => {
  const [intervalInput, setIntervalInput] = useState(currentInterval);
  const [isManageTagsOpen, setIsManageTagsOpen] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagPriority, setNewTagPriority] = useState<PriorityId>(PriorityId.ImportantNotUrgent);

  const handleApplyClick = () => {
    onApplyInterval(intervalInput);
  };

  const handleAddTagClick = () => {
    if (newTagName.trim()) {
      onAddTag(newTagName.trim(), newTagPriority);
      setNewTagName('');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
      {/* Top Header & Interval Settings */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-6 h-6 text-indigo-600" />
            日程规划
          </h1>
        </div>
        <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
          <span className="text-sm text-slate-500 pl-2">间隔:</span>
          <input
            type="number"
            min="1"
            max="1440"
            value={intervalInput}
            onChange={(e) => setIntervalInput(parseInt(e.target.value) || 0)}
            className="w-16 px-2 py-1 text-center font-bold bg-white border border-slate-300 rounded outline-none focus:border-indigo-500"
          />
          <button
            onClick={handleApplyClick}
            className="px-3 py-1 bg-indigo-600 text-white text-sm font-medium rounded hover:bg-indigo-700 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Tags Management Toggle */}
      <div className="border-t border-slate-100 pt-4">
        <button
          onClick={() => setIsManageTagsOpen(!isManageTagsOpen)}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-indigo-600 font-medium mb-3 transition-colors w-full justify-between"
        >
          <span className="flex items-center gap-2">
            <TagIcon className="w-4 h-4" /> 管理常用事项分类
          </span>
          <span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-500">
            {isManageTagsOpen ? '收起' : '展开'}
          </span>
        </button>

        {/* Expandable Area */}
        <AnimatePresence>
          {isManageTagsOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-4">
                <div className="text-xs text-slate-500 mb-3">
                  在此处预先定义事项及其所属象限。修改此处不会影响已登记的历史记录。
                </div>

                {/* New Tag Input */}
                <div className="flex flex-col gap-3 mb-4 p-3 bg-white rounded border border-slate-200 shadow-sm">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      placeholder="输入新事项名称 (如: 健身)..."
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <button
                      onClick={handleAddTagClick}
                      disabled={!newTagName}
                      className="px-4 py-2 bg-indigo-600 text-white rounded text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" /> 添加
                    </button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {Object.values(PRIORITIES).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setNewTagPriority(p.id)}
                        className={`text-xs p-2 rounded border flex items-center justify-center gap-1 transition-all ${
                          newTagPriority === p.id
                            ? `${p.bgSoft} ${p.text} ${p.border} ring-1 ring-offset-1 ring-current font-bold`
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <div className={`w-2 h-2 rounded-full ${p.color}`}></div>
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Existing Tags List */}
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => {
                    const pConfig = PRIORITIES[tag.priority];
                    return (
                      <div
                        key={tag.name}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 bg-white border ${
                          pConfig?.border || 'border-slate-200'
                        } rounded-lg text-sm shadow-sm`}
                      >
                        <span className={`w-2 h-2 rounded-full ${pConfig?.color || 'bg-slate-300'}`}></span>
                        <span className="text-slate-700 font-medium">{tag.name}</span>
                        <button
                          onClick={() => onDeleteTag(tag.name)}
                          className="text-slate-300 hover:text-red-500 ml-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ControlPanel;