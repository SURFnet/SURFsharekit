import "../i18n";
import TaskHelper, {TASK_TYPE} from "./TaskHelper";

// Security audit F01: the institute title of a claim ends up in dangerouslySetInnerHTML
test('claim task title does not render HTML from the institute title', () => {
    const task = {
        type: TASK_TYPE.CLAIM,
        data: JSON.stringify({
            claim: {
                instituteTitle: '<img src=x onerror=alert(1)>',
                claimedPerson: {id: 'person-id', fullName: 'Jan Jansen'}
            }
        })
    };

    const container = document.createElement('div');
    container.innerHTML = TaskHelper.getTaskTitle(task);

    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.innerHTML).toContain('Jan Jansen');
});
