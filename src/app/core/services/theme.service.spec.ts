import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService | undefined;
  let documentStub: Document;
  let dataset: Record<string, string>;
  let query: {
    matches: boolean;
    addEventListener: jasmine.Spy;
    removeEventListener: jasmine.Spy;
  };
  let storage: jasmine.SpyObj<Storage>;
  let changeListener: () => void;

  function initialize(): ThemeService {
    service = new ThemeService(documentStub, 'browser');
    return service;
  }

  beforeEach(() => {
    dataset = {};
    storage = jasmine.createSpyObj<Storage>('Storage', ['getItem', 'setItem']);
    storage.getItem.and.returnValue(null);
    query = {
      matches: false,
      addEventListener: jasmine.createSpy('addEventListener').and.callFake(
        (_event: string, listener: () => void) => { changeListener = listener; }
      ),
      removeEventListener: jasmine.createSpy('removeEventListener')
    };
    documentStub = {
      defaultView: { localStorage: storage, matchMedia: jasmine.createSpy().and.returnValue(query) },
      documentElement: { dataset }
    } as unknown as Document;
  });

  afterEach(() => {
    service?.ngOnDestroy();
    service = undefined;
  });

  it('initializes from a valid stored preference', () => {
    storage.getItem.and.returnValue('dark');

    expect(initialize().preference()).toBe('dark');
    expect(dataset['theme']).toBe('dark');
  });

  it('applies and persists explicit dark and light selections', () => {
    const theme = initialize();

    theme.setPreference('dark');
    expect(dataset['theme']).toBe('dark');
    expect(storage.setItem).toHaveBeenCalledWith('nexus-ui.theme', 'dark');

    theme.setPreference('light');
    expect(dataset['theme']).toBe('light');
    expect(storage.setItem).toHaveBeenCalledWith('nexus-ui.theme', 'light');
  });

  it('resolves system mode and only follows system changes in that mode', () => {
    query.matches = true;
    const theme = initialize();
    expect(theme.preference()).toBe('system');
    expect(dataset['theme']).toBe('dark');

    query.matches = false;
    changeListener();
    expect(dataset['theme']).toBe('light');

    theme.setPreference('dark');
    changeListener();
    expect(dataset['theme']).toBe('dark');

    theme.setPreference('system');
    expect(dataset['theme']).toBe('light');
    expect(storage.setItem).toHaveBeenCalledWith('nexus-ui.theme', 'system');
  });

  it('uses system mode for an invalid stored value', () => {
    storage.getItem.and.returnValue('sepia');

    expect(initialize().preference()).toBe('system');
    expect(dataset['theme']).toBe('light');
  });

  it('keeps theme switching available when storage access throws', () => {
    storage.getItem.and.throwError('Storage is blocked');
    storage.setItem.and.throwError('Storage is blocked');
    const theme = initialize();

    expect(theme.preference()).toBe('system');
    expect(() => theme.setPreference('dark')).not.toThrow();
    expect(dataset['theme']).toBe('dark');
  });

  it('removes the system preference listener on destruction', () => {
    initialize().ngOnDestroy();
    service = undefined;

    expect(query.removeEventListener).toHaveBeenCalledOnceWith('change', changeListener);
  });
});
