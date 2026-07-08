'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { knowledgeApi } from '@agent/shared';
import { Document } from '@agent/shared';

export type TaskStatus =
  | 'PENDING'
  | 'UPLOADING'
  | 'PARSING'
  | 'INDEXING'
  | 'VECTORIZING'
  | 'KNOWLEDGE_GRAPH'
  | 'COMPLETED'
  | 'FAILED';

export interface ProcessingTask {
  documentId: string;
  title: string;
  progress: number;
  status: TaskStatus;
  message: string;
  step?: string;
}

interface UseDocumentTasksOptions {
  onTaskComplete?: () => void;
}

export function useDocumentTasks({ onTaskComplete }: UseDocumentTasksOptions = {}) {
  const [tasks, setTasks] = useState<Record<string, ProcessingTask>>({});
  const pollingRefs = useRef<Record<string, number>>({});

  const stopPolling = useCallback((documentId: string) => {
    const id = pollingRefs.current[documentId];
    if (id) {
      clearInterval(id);
      delete pollingRefs.current[documentId];
    }
  }, []);

  const startPolling = useCallback((documentId: string, title: string) => {
    stopPolling(documentId);

    setTasks((prev) => ({
      ...prev,
      [documentId]: {
        documentId,
        title,
        progress: 10,
        status: 'UPLOADING',
        message: '开始处理',
      },
    }));

    const intervalId = window.setInterval(async () => {
      try {
        const response = await knowledgeApi.getTaskStatus(documentId);
        if (!response.success || !response.data) return;

        const { progress, status, message, step } = response.data;
        setTasks((prev) => ({
          ...prev,
          [documentId]: {
            documentId,
            title,
            progress,
            status: status as TaskStatus,
            message,
            step,
          },
        }));

        if (status === 'COMPLETED' || status === 'FAILED') {
          stopPolling(documentId);
          setTimeout(() => {
            onTaskComplete?.();
            setTasks((prev) => {
              const next = { ...prev };
              delete next[documentId];
              return next;
            });
          }, 1000);
        }
      } catch {
        stopPolling(documentId);
      }
    }, 2000);

    pollingRefs.current[documentId] = intervalId;
  }, [onTaskComplete, stopPolling]);

  const trackDocumentIfProcessing = useCallback((doc: Document) => {
    if (doc.status === 'PENDING' || doc.embeddingStatus === 'PENDING') {
      startPolling(doc.id, doc.title);
    }
  }, [startPolling]);

  const clearTask = useCallback((documentId: string) => {
    stopPolling(documentId);
    setTasks((prev) => {
      const next = { ...prev };
      delete next[documentId];
      return next;
    });
  }, [stopPolling]);

  useEffect(() => {
    return () => {
      Object.values(pollingRefs.current).forEach((id) => clearInterval(id));
    };
  }, []);

  return {
    tasks,
    taskList: Object.values(tasks),
    startPolling,
    stopPolling,
    clearTask,
    trackDocumentIfProcessing,
  };
}
