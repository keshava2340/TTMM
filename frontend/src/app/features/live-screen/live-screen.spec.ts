import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LiveScreen } from './live-screen';

describe('LiveScreen', () => {
  let component: LiveScreen;
  let fixture: ComponentFixture<LiveScreen>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LiveScreen]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LiveScreen);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
