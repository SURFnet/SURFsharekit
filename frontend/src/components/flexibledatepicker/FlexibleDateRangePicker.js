import React, { useState, useEffect, useRef } from 'react';
import DatePicker from 'react-multi-date-picker';
import { useTranslation } from 'react-i18next';
import datepicker_nl from '../../resources/locales/nl/datepicker_nl';
import datepicker_en from '../../resources/locales/en/datepicker_en';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendar, faChevronDown } from "@fortawesome/free-solid-svg-icons";

function FlexibleDateRangePicker({ dateFrom, dateUntil, onChange }) {
    const { i18n, t } = useTranslation();
    const [precision, setPrecision] = useState('full');
    const [values, setValues] = useState([]);
    const inputRef = useRef();
    const lastEmitted = useRef(null);

    const emit = (from, until) => {
        lastEmitted.current = { from, until };
        onChange({ dateFrom: from, dateUntil: until });
    };

    const locale = i18n.language === 'nl' ? datepicker_nl : datepicker_en;

    const timeOf = (value) => (value ? new Date(value).getTime() : null);

    // Synchroniseer inkomende props naar de picker state, maar alleen wanneer ze
    // echt een andere periode voorstellen dan wat we lokaal al tonen. Anders zou
    // de echo van onze eigen onChange de waarde opnieuw zetten -> flikkering.
    useEffect(() => {
        // Our own emit coming back: keep local state (may hold a pending single click).
        if (lastEmitted.current && lastEmitted.current.from === dateFrom && lastEmitted.current.until === dateUntil) return;

        const propFrom = timeOf(dateFrom);
        const propUntil = timeOf(dateUntil);
        const curFrom = timeOf(values[0]);
        const curUntil = timeOf(values[1]);

        if (propFrom === curFrom && propUntil === curUntil) return;

        const newValues = [];
        if (dateFrom) newValues.push(new Date(dateFrom));
        if (dateUntil) newValues.push(new Date(dateUntil));
        setValues(newValues);
    }, [dateFrom, dateUntil]);

    const dateToString = (date, currentPrecision, isEnd = false) => {
        if (!date) return null;
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');

        switch (currentPrecision) {
            case 'year': return isEnd ? `${year}-12-31` : `${year}-01-01`;
            case 'month':
                if (isEnd) {
                    const lastDay = new Date(year, d.getMonth() + 1, 0).getDate();
                    return `${year}-${month}-${lastDay}`;
                }
                return `${year}-${month}-01`;
            case 'full': return `${year}-${month}-${day}`;
            default: return null;
        }
    };

    const handleDateChange = (rangeValues) => {
        if (rangeValues.length === 2) {
            const fromStr = dateToString(rangeValues[0], precision, false);
            const untilStr = dateToString(rangeValues[1], precision, true);
            setValues([new Date(fromStr), new Date(untilStr)]);
            emit(fromStr, untilStr);
            inputRef.current?.closeCalendar();
        } else if (rangeValues.length === 0) {
            setValues([]);
            emit(null, null);
        } else {
            // First click: keep the picker waiting for an end date ("van ... tot").
            setValues(rangeValues);
            // In year/month precision one click is already a full period, so it's
            // valid on its own if the user closes the picker without a second click.
            if (precision !== 'full') {
                emit(dateToString(rangeValues[0], precision, false), dateToString(rangeValues[0], precision, true));
            }
        }
    };

    return (
        <div className="w-full" style={{ width: '100%' }}>
            <div className="field-input-wrapper text-field" style={{ width: '100%', borderRadius: '2px 20px 20px 20px' }}>
                <div className="datepicker-wrapper" style={{ display: 'flex', alignItems: 'center', width: '100%', position: 'relative', height: '50px' }}>
                    <FontAwesomeIcon icon={faCalendar} style={{ marginLeft: '15px', color: '#666' }} />

                    <DatePicker
                        ref={inputRef}
                        value={values}
                        onChange={handleDateChange}
                        range
                        rangeHover
                        // rmdp gives a lone first click no "start" class, so mark the pending state to style it solid.
                        className={values.length === 1 ? 'rmdp-range-pending' : ''}
                        numberOfMonths={1}
                        format={precision === 'year' ? 'YYYY' : precision === 'month' ? 'MM-YYYY' : 'DD-MM-YYYY'}
                        locale={locale}
                        onlyMonthPicker={precision === 'month'}
                        onlyYearPicker={precision === 'year'}
                        containerStyle={{ width: '100%' }}
                        render={(value, openCalendar) => (
                            <input
                                className="field-input text"
                                style={{ width: '100%', border: 'none', background: 'transparent', paddingLeft: '12px', marginRight: '12px', cursor: 'pointer' }}
                                value={value}
                                placeholder={t('datepicker.placeholder') || "Selecteer periode"}
                                readOnly={true}
                                onClick={openCalendar}
                            />
                        )}
                    >
                        <div style={{ padding: '10px', borderBottom: '1px solid #eee', display: 'flex', gap: '8px', justifyContent: 'center', background: '#fff' }}>
                            {['year', 'month', 'full'].map((p) => (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => setPrecision(p)}
                                    style={{ padding: '6px 12px', fontSize: '12px', border: '1px solid #ddd', borderRadius: '4px', background: precision === p ? '#906af1' : '#f5f5f5', color: precision === p ? '#fff' : '#333', cursor: 'pointer', fontWeight: '600' }}
                                >
                                    {t(`datepicker.precision_${p}`)}
                                </button>
                            ))}
                        </div>
                    </DatePicker>

                    <FontAwesomeIcon icon={faChevronDown} style={{ marginRight: '15px', color: '#666', cursor: 'pointer' }} onClick={() => inputRef.current?.openCalendar()} />
                </div>
            </div>
        </div>
    );
}

export default FlexibleDateRangePicker;