import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { Spinner, EmptyState } from 'lotus-ui';
import { apiGet } from '../lib/api';

interface TreeNode {
  name: string;
  path: string;
  count?: number;
  children?: TreeNode[];
  docs?: { id: number; title: string }[];
}

interface DocEntry {
  id: number;
  title: string;
  path: string;
}

const Wrapper = styled.div`
  display: flex; gap: 24px;
  @media (max-width: 768px) {
    flex-direction: column; gap: 12px;
  }
`;
const TreePanel = styled.div`
  width: 300px; flex-shrink: 0; overflow-y: auto;
  border-right: 1px solid ${({ theme }) => theme.borders.primary};
  padding-right: 16px;
  max-height: calc(100vh - 160px);
  @media (max-width: 768px) {
    width: 100%; border-right: none; padding-right: 0;
    border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
    padding-bottom: 12px; max-height: 40vh;
  }
`;
const ContentPanel = styled.div`
  flex: 1; overflow-y: auto;
  max-height: calc(100vh - 160px);
`;
const TreeItem = styled.div<{ $depth: number; $active?: boolean; $leaf?: boolean }>`
  padding: 6px 8px; padding-left: ${({ $depth }) => 8 + $depth * 16}px;
  border-radius: 6px; cursor: pointer; font-size: 13px;
  color: ${({ $active, theme }) => $active ? theme.textColors.primary : theme.textColors.secondary};
  background: ${({ $active, theme }) => $active ? theme.bg.hover : 'transparent'};
  -webkit-tap-highlight-color: transparent;
  &:hover { background: ${({ theme }) => theme.bg.hover}; }
  @media (max-width: 768px) {
    padding: 10px 8px; padding-left: ${({ $depth }) => 8 + $depth * 16}px;
    font-size: 14px;
  }
`;
const DocItem = styled.div`
  padding: 16px; border-radius: 8px; cursor: pointer;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  margin-bottom: 8px; transition: all 150ms ease;
  -webkit-tap-highlight-color: transparent;
  &:hover { border-color: ${({ theme }) => theme.colors.purple}; }
  @media (max-width: 768px) {
    padding: 14px;
    &:active { border-color: ${({ theme }) => theme.colors.purple}; }
  }
`;
const DocTitle = styled.h3`
  font-size: 15px; color: ${({ theme }) => theme.textColors.primary}; margin: 0 0 4px;
`;
const DocMeta = styled.div`
  font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary};
`;

const TreeTitle = styled.h3`
  margin: 0 0 12px; font-size: 14px;
  color: ${({ theme }) => theme.textColors.primary};
`;

const ContentTitle = styled.h3`
  margin: 0 0 16px; font-size: 16px;
  color: ${({ theme }) => theme.textColors.primary};
`;

const EmptyHint = styled.h3`
  margin: 0 0 12px; font-size: 14px;
  color: ${({ theme }) => theme.textColors.primary};
`;

export const BrowsePage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [currentDocs, setCurrentDocs] = useState<DocEntry[]>([]);
  const [allNodes, setAllNodes] = useState<Map<string, TreeNode>>(new Map());
  const [dirTitle, setDirTitle] = useState('');

  useEffect(() => {
    apiGet('/api/v1/kb/tree').then((data: any) => {
      const t = data?.tree || data || {};
      const nodes = new Map<string, TreeNode>();
      const buildList = (obj: Record<string, any>, parentPath = ''): TreeNode[] =>
        Object.entries(obj)
          .filter(([key]) => key !== '_count' && key !== '_children' && key !== '_docs')
          .map(([key, val]) => {
          const path = parentPath ? `${parentPath}/${key}` : key;
          const hasChildren = val._children && Object.keys(val._children).length > 0;
          const node: TreeNode = {
            name: key,
            path,
            count: val._count,
            children: hasChildren ? buildList(val._children, path) : undefined,
            docs: (hasChildren ? null : val._docs) || undefined,
          };
          nodes.set(path, node);
          return node;
        });
      const list = buildList(t);
      setTree(list);
      setAllNodes(nodes);
      setLoading(false);
    });
  }, []);

  const toggleExpand = (path: string, node: TreeNode) => {
    if (!node.children && node.docs) {
      // STRIPPED
      setSelectedPath(path);
      setCurrentDocs(node.docs.map(d => ({ id: d.id, title: d.title, path })));
      setDirTitle(node.name);
      return;
    }
    // STRIPPED
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path); else next.add(path);
      return next;
    });
  };

  const renderTree = (nodes: TreeNode[], depth = 0) =>
    nodes.map(node => (
      <React.Fragment key={node.path}>
        <TreeItem
          $depth={depth}
          $active={selectedPath === node.path}
          $leaf={!node.children}
          onClick={() => toggleExpand(node.path, node)}
        >
          {node.children ? (expanded.has(node.path) ? '📂' : '📁') : '📄'}
          {' '}{node.name} {node.count !== undefined && `(${node.count})`}
        </TreeItem>
        {node.children && expanded.has(node.path) && renderTree(node.children, depth + 1)}
      </React.Fragment>
    ));

  if (loading) return <Spinner />;

  return (
    <Wrapper>
      <TreePanel>
        <TreeTitle>{t('browse.title', { ns: 'browse' })}</TreeTitle>
        {tree.length === 0 ? <EmptyState message={t('browse.empty_tree', { ns: 'browse' })} /> : renderTree(tree)}
      </TreePanel>
      <ContentPanel>
        {currentDocs.length > 0 ? (
          <>
            <ContentTitle>{dirTitle}</ContentTitle>
            {currentDocs.map(doc => (
              <DocItem key={doc.id} onClick={() => navigate(`/read/${doc.id}`)}>
                <DocTitle>{doc.title}</DocTitle>
                <DocMeta>{doc.path}</DocMeta>
              </DocItem>
            ))}
          </>
        ) : (
          <EmptyHint>{t('browse.select_dir', { ns: 'browse' })}</EmptyHint>
        )}
      </ContentPanel>
    </Wrapper>
  );
};
