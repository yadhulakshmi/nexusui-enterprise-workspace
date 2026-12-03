import { pageWindow } from './page-window';

describe('Paginated result window', () => {
  it('keeps the last populated page available when reactive results shrink', () => {
    expect(pageWindow(41, 20, 2)).toEqual({ index: 2, start: 40, end: 60, hasNext: false });
    expect(pageWindow(21, 20, 2)).toEqual({ index: 1, start: 20, end: 40, hasNext: false });
    expect(pageWindow(0, 20, 2)).toEqual({ index: 0, start: 0, end: 20, hasNext: false });
  });
});
