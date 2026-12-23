import React, { useState, useEffect, useRef } from 'react';
import DatePicker from 'react-multi-date-picker';
import { useTranslation } from 'react-i18next';
import datepicker_nl from '../../resources/locales/nl/datepicker_nl';
import datepicker_en from '../../resources/locales/en/datepicker_en';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendar, faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { validateDependencyKeyGroup } from "../../util/DependencyKeyValidation";

function FlexibleDatePicker({
                                defaultValue,
                                onChange,
                                error,
                                label,
                                placeholder = 'Selecteer een datum',
                                readonly = false,
                                register,
                                name,
                                isRequired,
                                validationRegex,
                                extraValidation,
                                dependencyKey,
                                dependencyGroupKeys,
                                dependencyGroupLabels,
                                getValues,
                                hardHint,
                                isValid,
                                hasError
                            }) {
    const { i18n, t } = useTranslation();
    const [precision, setPrecision] = useState('full');
    const [selectedDate, setSelectedDate] = useState(null);
    const [displayValue, setDisplayValue] = useState('');
    const [validationError, setValidationError] = useState('');
    const inputRef = useRef();

    const locale = i18n.language === 'nl' ? datepicker_nl : datepicker_en;

    let classAddition = '';
    classAddition += (readonly ? ' disabled readonly-hidden' : '');
    classAddition += (isValid ? ' valid' : '');
    classAddition += (hasError || error || validationError ? ' invalid' : '');

    function validateWithRegex(value, regex) {
        if (!regex) return true;
        if (!value && !isRequired) return true;
        return RegExp(regex).test(value);
    }

    function runExtraValidation(value) {
        if (!extraValidation) return true;
        if (!value && !isRequired) return true;
        return extraValidation(value);
    }

    useEffect(() => {
        if (register && name) {
            register(name, {
                required: isRequired,
                value: defaultValue,
                validate: (v) => {
                    if (!v && !isRequired) return true;
                    if (!v && isRequired) return false;

                    if (!validateWithRegex(v, validationRegex)) {
                        return false;
                    }
                    if (!runExtraValidation(v)) {
                        return false;
                    }
                    return validateDependencyKeyGroup({
                        dependencyKey,
                        dependencyGroupKeys,
                        dependencyGroupLabels,
                        getValues
                    });
                }
            });
        }
    }, [register, name, isRequired, validationRegex, extraValidation, dependencyKey, dependencyGroupKeys, dependencyGroupLabels, getValues, defaultValue]);

    useEffect(() => {
        if (!defaultValue) {
            setSelectedDate(null);
            setDisplayValue('');
            setValidationError('');
            return;
        }

        const cleanValue = defaultValue.split(' ')[0];
        let dateToSet = null;
        let detectedPrecision = 'full';

        if (cleanValue.includes('-')) {
            const parts = cleanValue.split('-');

            if (parts[0].length === 4) {
                const year = parseInt(parts[0], 10);
                if (parts.length === 1) {
                    detectedPrecision = 'year';
                    dateToSet = new Date(year, 0, 1);
                } else if (parts.length === 2) {
                    detectedPrecision = 'month';
                    dateToSet = new Date(year, parseInt(parts[1], 10) - 1, 1);
                } else if (parts.length === 3) {
                    detectedPrecision = 'full';
                    dateToSet = new Date(year, parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
                }
            } else {
                const year = parseInt(parts[2], 10);
                detectedPrecision = 'full';
                dateToSet = new Date(year, parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
            }
        } else if (cleanValue.length === 4) {
            detectedPrecision = 'year';
            dateToSet = new Date(parseInt(cleanValue, 10), 0, 1);
        }

        if (dateToSet && !isNaN(dateToSet.getTime())) {
            setSelectedDate(dateToSet);
            setPrecision(detectedPrecision);
            updateDisplayValue(dateToSet, detectedPrecision);
            setValidationError('');
        }
    }, [defaultValue]);

    const updateDisplayValue = (date, currentPrecision) => {
        if (!date) {
            setDisplayValue('');
            return;
        }

        try {
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = date.getFullYear();

            switch (currentPrecision) {
                case 'year':
                    setDisplayValue(year.toString());
                    break;
                case 'month':
                    setDisplayValue(`${month}-${year}`);
                    break;
                case 'full':
                    setDisplayValue(`${day}-${month}-${year}`);
                    break;
                default:
                    setDisplayValue('');
            }
        } catch (err) {
            setDisplayValue('');
        }
    };

    const dateToString = (date, currentPrecision) => {
        if (!date) return null;

        try {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');

            switch (currentPrecision) {
                case 'year':
                    return year.toString();
                case 'month':
                    return `${month}-${year}`;
                case 'full':
                    return `${day}-${month}-${year}`;
                default:
                    return null;
            }
        } catch (err) {
            return null;
        }
    };

    const handleDateChange = (date) => {
        const jsDate = date && typeof date.toDate === 'function' ? date.toDate() : date;

        setSelectedDate(jsDate);
        if (jsDate) {
            updateDisplayValue(jsDate, precision);
            const stringValue = dateToString(jsDate, precision);
            if (stringValue) {
                onChange(stringValue, precision);
            }
        } else {
            setDisplayValue('');
            onChange(null, precision);
        }
    };

    const handlePrecisionChange = (newPrecision) => {
        setPrecision(newPrecision);

        if (selectedDate) {
            updateDisplayValue(selectedDate, newPrecision);
            const stringValue = dateToString(selectedDate, newPrecision);
            if (stringValue) {
                onChange(stringValue, newPrecision);
            }
        }
    };

    const finalError = error || validationError;

    if (readonly) {
        return (
            <div className="field-input-wrapper text-field">
                <div className="field-input text readonly">
                    {displayValue || defaultValue || '-'}
                </div>
            </div>
        );
    }

    return (
        <div style={{ width: '100%', maxWidth: '330px' }}>
            <div className={`field-input-wrapper text-field ${classAddition}`} style={{ width: '100%', borderRadius: '2px 20px 20px 20px' }}>
                <div className="datepicker-wrapper" style={{ display: 'flex', alignItems: 'center', width: '100%', position: 'relative', height: '50px' }}>

                            <FontAwesomeIcon icon={faCalendar} style={{ marginLeft: '15px', color: '#666' }} />

                            <DatePicker
                                ref={inputRef}
                                value={selectedDate}
                                onChange={handleDateChange}
                                format={precision === 'year' ? 'YYYY' : precision === 'month' ? 'MM-YYYY' : 'DD-MM-YYYY'}
                                disabled={readonly}
                                locale={locale}
                                onlyMonthPicker={precision === 'month'}
                                onlyYearPicker={precision === 'year'}
                                offsetY={5}
                                highlightToday={false}
                                containerStyle={{
                                    width: '100%'
                                }}
                                render={(value, openCalendar) => (
                                    <input
                                        className="field-input text"
                                        style={{ width: '100%', border: 'none', background: 'transparent', paddingLeft: '12px', cursor: 'pointer', outline: 'none' }}
                                        value={value}
                                        placeholder={placeholder}
                                        readOnly={true}
                                        onClick={openCalendar}
                                    />
                                )}
                            >
                                <div style={{
                                    padding: '10px',
                                    borderBottom: '1px solid #eee',
                                    display: 'flex',
                                    gap: '8px',
                                    justifyContent: 'center',
                                    background: '#fff'
                                }}>
                                    <button type="button" onClick={() => handlePrecisionChange('year')} style={{ padding: '6px 12px', fontSize: '12px', border: '1px solid #ddd', borderRadius: '4px', background: precision === 'year' ? '#906af1' : '#f5f5f5', color: precision === 'year' ? '#fff' : '#333', cursor: 'pointer', fontWeight: '600' }}>{t('datepicker.precision_year')}</button>
                                    <button type="button" onClick={() => handlePrecisionChange('month')} style={{ padding: '6px 12px', fontSize: '12px', border: '1px solid #ddd', borderRadius: '4px', background: precision === 'month' ? '#906af1' : '#f5f5f5', color: precision === 'month' ? '#fff' : '#333', cursor: 'pointer', fontWeight: '600' }}>{t('datepicker.precision_month')}</button>
                                    <button type="button" onClick={() => handlePrecisionChange('full')} style={{ padding: '6px 12px', fontSize: '12px', border: '1px solid #ddd', borderRadius: '4px', background: precision === 'full' ? '#906af1' : '#f5f5f5', color: precision === 'full' ? '#fff' : '#333', cursor: 'pointer', fontWeight: '600' }}>{t('datepicker.precision_full')}</button>
                                </div>
                            </DatePicker>

                            <FontAwesomeIcon icon={faChevronDown} style={{ marginRight: '15px', color: '#666', cursor: 'pointer' }} onClick={() => inputRef.current?.openCalendar()} />
                </div>
            </div>
            {finalError && <div className="field-error" style={{ display: 'block', marginTop: '5px' }}>{finalError}</div>}
            {hardHint && <div className="hard-hint">{hardHint}</div>}
            <input type="hidden" value={displayValue} />
        </div>
    );
}

export default FlexibleDatePicker;