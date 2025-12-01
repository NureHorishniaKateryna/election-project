import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ElectionResultsPublic } from './election-results-public';

describe('ElectionResultsPublic', () => {
  let component: ElectionResultsPublic;
  let fixture: ComponentFixture<ElectionResultsPublic>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ElectionResultsPublic]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ElectionResultsPublic);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
